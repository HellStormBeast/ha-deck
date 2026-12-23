// Minimal Home Assistant WebSocket client with auto-reconnect.
// Uses the global WebSocket (Node >= 22).
import { EventEmitter } from "node:events";
import { T, tr, locale } from "./i18n.js";

export class HAClient extends EventEmitter {
	constructor() {
		super();
		this.url = "";
		this.token = "";
		this.ws = null;
		this.id = 1;
		this.pending = new Map();
		this.states = new Map();
		this.services = {};
		this.registry = null; // entity registry (display list), null until loaded
		this.devices = [];
		this.status = "unconfigured"; // unconfigured | connecting | connected | auth_failed | error
		this.statusText = "";
		this.retryTimer = null;
		this.retryDelay = 2000;
		this.generation = 0;
	}

	static wsUrl(url) {
		let u = String(url || "").trim().replace(/\/+$/, "");
		if (!u) return "";
		if (!/^[a-z]+:\/\//i.test(u)) {
			// "192.168.1.5" or "homeassistant.local" → assume default HA port
			u = "http://" + u;
			const parsed = new URL(u);
			if (!parsed.port) u = `http://${parsed.host}:8123${parsed.pathname.replace(/\/$/, "")}`;
		}
		const parsed = new URL(u);
		const proto = parsed.protocol === "https:" || parsed.protocol === "wss:" ? "wss:" : "ws:";
		return `${proto}//${parsed.host}${parsed.pathname.replace(/\/$/, "")}/api/websocket`;
	}

	configure(url, token) {
		if (url === this.url && token === this.token && (this.status === "connected" || this.status === "connecting")) return;
		this.url = url || "";
		this.token = token || "";
		this.connect();
	}

	setStatus(status, text = "") {
		this.status = status;
		this.statusText = T(text);
		this.emit("status", status, text);
	}

	close() {
		this.generation++;
		clearTimeout(this.retryTimer);
		if (this.ws) {
			try { this.ws.close(); } catch {}
			this.ws = null;
		}
		for (const p of this.pending.values()) p.reject(new Error(T("Verbindung getrennt")));
		this.pending.clear();
	}

	connect() {
		this.close();
		if (!this.url || !this.token) {
			this.setStatus("unconfigured", "Adresse und Token fehlen");
			return;
		}
		let target;
		try { target = HAClient.wsUrl(this.url); } catch { this.setStatus("error", "Ungültige Adresse"); return; }
		const gen = this.generation;
		this.setStatus("connecting", "Verbinde …");
		let ws;
		try { ws = new WebSocket(target); } catch (e) { this.setStatus("error", "Ungültige Adresse"); return; }
		this.ws = ws;

		ws.addEventListener("message", (ev) => {
			if (gen !== this.generation) return;
			let msgs;
			try { msgs = JSON.parse(ev.data); } catch { return; }
			for (const msg of Array.isArray(msgs) ? msgs : [msgs]) this.handle(msg);
		});
		ws.addEventListener("close", () => {
			if (gen !== this.generation) return;
			this.ws = null;
			for (const p of this.pending.values()) p.reject(new Error(T("Verbindung getrennt")));
			this.pending.clear();
			if (this.status !== "auth_failed") {
				this.setStatus("error", "Keine Verbindung – neuer Versuch …");
				this.retryTimer = setTimeout(() => this.connect(), this.retryDelay);
				this.retryDelay = Math.min(this.retryDelay * 2, 30000);
			}
		});
		ws.addEventListener("error", () => {});
	}

	send(msg) {
		if (!this.ws || this.ws.readyState !== 1) return Promise.reject(new Error(T("Nicht verbunden")));
		const id = this.id++;
		return new Promise((resolve, reject) => {
			this.pending.set(id, { resolve, reject });
			this.ws.send(JSON.stringify({ ...msg, id }));
			setTimeout(() => {
				if (this.pending.has(id)) {
					this.pending.delete(id);
					reject(new Error(T("Zeitüberschreitung")));
				}
			}, 15000);
		});
	}

	async handle(msg) {
		switch (msg.type) {
			case "auth_required":
				this.ws.send(JSON.stringify({ type: "auth", access_token: this.token }));
				return;
			case "auth_invalid":
				this.setStatus("auth_failed", "Token ungültig");
				try { this.ws.close(); } catch {}
				return;
			case "auth_ok":
				this.retryDelay = 2000;
				try { await this.afterAuth(); } catch (e) { this.setStatus("error", e.message); }
				return;
			case "result": {
				const p = this.pending.get(msg.id);
				if (!p) return;
				this.pending.delete(msg.id);
				if (msg.success) p.resolve(msg.result);
				else p.reject(new Error(msg.error?.message || "Fehler"));
				return;
			}
			case "event": {
				const data = msg.event?.data;
				if (msg.event?.event_type === "state_changed" && data) {
					if (data.new_state) this.states.set(data.entity_id, data.new_state);
					else this.states.delete(data.entity_id);
					this.emit("state", data.entity_id, data.new_state);
				} else if (/_registry_updated$/.test(msg.event?.event_type)) {
					clearTimeout(this.registryTimer);
					this.registryTimer = setTimeout(() => this.loadRegistry(), 1000);
				}
				return;
			}
		}
	}

	async afterAuth() {
		const [states, services] = await Promise.all([
			this.send({ type: "get_states" }),
			this.send({ type: "get_services" }).catch(() => ({})),
		]);
		this.states = new Map(states.map((s) => [s.entity_id, s]));
		this.services = services || {};
		await this.send({ type: "subscribe_events", event_type: "state_changed" });
		this.setStatus("connected", tr(`Verbunden · ${this.states.size.toLocaleString(locale())} Entitäten`, `Connected · ${this.states.size.toLocaleString(locale())} entities`));
		this.emit("ready");
		// Only needed for printer keys, so it must not hold up or break the connection
		this.loadRegistry();
		for (const event_type of ["entity_registry_updated", "device_registry_updated"]) this.send({ type: "subscribe_events", event_type }).catch(() => {});
	}

	async loadRegistry() {
		try {
			const [ents, devs] = await Promise.all([
				this.send({ type: "config/entity_registry/list_for_display" }),
				this.send({ type: "config/device_registry/list" }),
			]);
			this.registry = ents?.entities || [];
			this.devices = devs || [];
		} catch {
			this.registry ??= []; // keep the last known list
		}
		this.emit("registry");
	}

	callService(domain, service, data = {}, target) {
		const msg = { type: "call_service", domain, service, service_data: data };
		if (target) msg.target = target;
		return this.send(msg);
	}
}
