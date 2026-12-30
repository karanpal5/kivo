// Standalone fallback for browsers without a speech service. meSpeak / eSpeak
// is GPL software. Original sources: https://github.com/mikolalysenko/mespeak
// The worker fetches engine files only. Answer text stays in the worker.
const root = "https://cdn.jsdelivr.net/npm/mespeak@2.0.2/";
self.module = { exports: {} };
importScripts(root + "src/ESpeak.js");
const EmbeddedSpeech = module.exports;
self.require = (name) => {
  if (name === "./ESpeak.js") return EmbeddedSpeech;
  throw Error("Unsupported speech module");
};
self.module = { exports: {} };
importScripts(root + "src/index.js");
const synth = module.exports;
const ready = Promise.all(
  ["src/mespeak_config.json", "voices/en/en-us.json"].map(async (path) => {
    const response = await fetch(root + path, {
      credentials: "omit",
      referrerPolicy: "no-referrer",
    });
    if (!response.ok) throw Error("Offline speech data unavailable");
    return response.json();
  }),
).then(([config, voice]) => {
  synth.loadConfig(config);
  synth.loadVoice(voice);
});
self.onmessage = async (e) => {
  try {
    await ready;
    const wav = synth.speak(String(e.data).slice(0, 2400), {
      rawdata: true,
      amplitude: 95,
      pitch: 47,
      speed: 158,
      wordgap: 1,
    });
    if (!wav || wav.byteLength < 45) throw Error("No speech");
    self.postMessage(wav, [wav]);
  } catch {
    self.postMessage(null);
  }
};
