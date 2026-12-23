// Tiny i18n helper: German or English, following the Stream Deck app language.
let lang = "en";

export function setLang(l) {
	lang = String(l || "").toLowerCase().startsWith("de") ? "de" : "en";
}
export const getLang = () => lang;

/** tr("Deutsch", "English") */
export const tr = (de, en) => (lang === "de" ? de : en);

/** Pick from a [de, en] pair */
export const pick = (pair) => (Array.isArray(pair) ? (lang === "de" ? pair[0] : pair[1] ?? pair[0]) : pair);

export const locale = () => (lang === "de" ? "de-DE" : "en-US");

// German UI strings -> English. Anything missing stays German.
const EN = {
	// states
	"An": "On", "Aus": "Off", "Offen": "Open", "Zu": "Closed", "Öffnet …": "Opening …", "Schließt …": "Closing …",
	"Verriegelt": "Locked", "Entriegelt": "Unlocked", "Verriegelt …": "Locking …", "Entriegelt …": "Unlocking …", "Blockiert": "Jammed",
	"Nicht verfügbar": "Unavailable", "Unbekannt": "Unknown", "Zuhause": "Home", "Unterwegs": "Away", "Spielt": "Playing",
	"Pausiert": "Paused", "Bereit": "Idle", "Standby": "Standby", "Lädt …": "Buffering …", "Reinigt": "Cleaning", "Angedockt": "Docked",
	"Fährt heim": "Returning", "Fehler": "Error", "Mäht": "Mowing", "Heizen": "Heat", "Kühlen": "Cool", "Auto": "Auto", "Trocknen": "Dry",
	"Lüften": "Fan", "Tag": "Day", "Nacht": "Night", "Aktiv": "Active", "Scharf (Zuhause)": "Armed (home)", "Scharf": "Armed",
	"Scharf (Nacht)": "Armed (night)", "Unscharf": "Disarmed", "Alarm!": "Alarm!", "Wartet": "Pending", "Ausführen": "Run", "Läuft …": "Running …",
	"Nicht gefunden": "Not found",
	// binary sensors
	"Bewegung": "Motion", "Ruhe": "Clear", "Belegt": "Occupied", "Frei": "Clear", "Anwesend": "Present", "Abwesend": "Away",
	"Nass": "Wet", "Trocken": "Dry", "Online": "Online", "Offline": "Offline", "Schwach": "Low", "OK": "OK", "Lädt": "Charging",
	"Lädt nicht": "Not charging", "Eingesteckt": "Plugged in", "Problem": "Problem", "Rauch!": "Smoke!", "Läuft": "Running",
	"Update": "Update", "Aktuell": "Up to date", "Vibration": "Vibration", "Geräusch": "Sound", "Hell": "Light", "Dunkel": "Dark",
	"Kalt": "Cold", "Heiß": "Hot", "Normal": "Normal",
	// weather
	"Klar": "Clear", "Bewölkt": "Cloudy", "Unwetter": "Severe", "Nebel": "Fog", "Hagel": "Hail", "Gewitter": "Thunderstorm",
	"Teils bewölkt": "Partly cloudy", "Starkregen": "Pouring", "Regen": "Rain", "Schnee": "Snow", "Schneeregen": "Sleet",
	"Sonnig": "Sunny", "Windig": "Windy",
	// climate
	"Fenster offen": "Window open", "Fenster zu": "Window closed", "Heizt gerade": "Heating", "Kühlt gerade": "Cooling", "Ruht": "Idle",
	"Luftfeuchte": "Humidity", "Absenken": "Setback", "Ziel": "Target", "Warm": "Warm", "Zieltemp.": "Target",
	"Einschalten": "Turn on", "Ausschalten": "Turn off", "Eco": "Eco", "Komfort": "Comfort", "Boost": "Boost", "Schlafen": "Sleep",
	// menus
	"Zurück": "Back", "Dunkler": "Dimmer", "Heller": "Brighter", "Helligkeit": "Brightness", "Kerze": "Candle", "Gemütlich": "Cozy",
	"Neutral": "Neutral", "Tageslicht": "Daylight", "Wärmer": "Warmer", "Kälter": "Cooler", "Kühler": "Cooler",
	"Rot": "Red", "Orange": "Orange", "Gelb": "Yellow", "Grün": "Green", "Türkis": "Cyan", "Blau": "Blue", "Lila": "Purple", "Pink": "Pink",
	"Öffnen": "Open", "Stopp": "Stop", "Schließen": "Close", "Position": "Position", "Lamellen": "Tilt",
	"Play": "Play", "Pause": "Pause", "Weiter": "Next", "Vorheriger": "Previous", "Leiser": "Volume −", "Lauter": "Volume +", "Stumm": "Mute",
	"Stumm aus": "Unmute", "Ein/Aus": "Power", "Lautstärke": "Volume", "Stufe": "Speed", "Modus": "Mode", "Start": "Start",
	"Zur Station": "Dock", "Orten": "Locate", "Spot": "Spot", "Saugkraft": "Suction", "Zusperren": "Lock", "Aufsperren": "Unlock",
	"Ein": "On", "Umschalten": "Toggle",
	// printer
	"Druckt": "Printing", "Fertig": "Finished", "Abgebrochen": "Failed", "Vorbereitung": "Preparing", "Filament": "Filament",
	"Kühlt ab": "Cooling", "Nivelliert": "Leveling", "Heizt auf": "Heating", "Kalibriert": "Calibrating", "Prüft": "Checking",
	"Kein Drucker": "No printer", "in HA gefunden": "found in HA", "Suche Drucker": "Looking for", "in HA …": "printers …",
	// key messages / status
	"Entität wählen": "Choose entity", "in Einstellungen": "in settings", "Einrichten": "Set up", "Adresse + Token": "Address + token",
	"Token ungültig": "Invalid token", "Einstellungen prüfen": "Check settings", "Keine Verbindung": "No connection", "zu HA": "to HA",
	"Adresse und Token fehlen": "Address and token missing", "Ungültige Adresse": "Invalid address", "Verbinde …": "Connecting …",
	"Keine Verbindung – neuer Versuch …": "No connection – retrying …", "Verbindung getrennt": "Disconnected", "Nicht verbunden": "Not connected",
	"Zeitüberschreitung": "Timeout", "Zusatzdaten sind kein gültiges JSON": "Extra data is not valid JSON",
	// camera
	"Kein Bild": "No picture", "Lade Bild …": "Loading …", "Kein JPEG-Bild": "Not a JPEG image", "Düse / Bett": "Nozzle / bed",
	// images
	"Bild für die Stream-Deck-Taste wählen": "Choose an image for the Stream Deck key", "Bild ist zu groß (max. 1,5 MB)": "Image is too large (max. 1.5 MB)",
	"Bitte PNG, JPG, SVG, WEBP oder GIF verwenden": "Please use PNG, JPG, SVG, WEBP or GIF",
	"Bitte eine Bild-URL oder einen Dateipfad angeben": "Please enter an image URL or file path", "Datei nicht gefunden": "File not found",
	"Dateiauswahl konnte nicht geöffnet werden": "Could not open the file dialog", "Dateiauswahl wird auf diesem System nicht unterstützt": "File dialog not supported on this system",
	"Unter der Adresse liegt kein Bild – bitte den direkten Bild-Link verwenden": "That address is not an image – please use the direct image link",
	"Bitte eine http(s)-Adresse angeben": "Please enter an http(s) address",
	// devices
	"Stream Deck (15 Tasten)": "Stream Deck (15 keys)",
};

/** Translate a German UI string (identity in German) */
export const T = (s) => (lang === "de" || s == null ? s : EN[s] ?? s);
