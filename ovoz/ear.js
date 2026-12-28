// O‘qi · ovozli tekshirish: «quloq» — modelni ishlatadigan jarayon. Ikkitasi yonma-yon ishlaydi: biri o‘qishni jonli kuzatadi, biri puxta tinglaydi.
import * as E from "./engine.js";
import * as ort from "./ort.wasm.min.mjs";
let sess = null, sp = null, id = null, mjs = null;
async function hear(k) {
  const out = await sess.run({ mel: new ort.Tensor("float32", E.mel(sp, k), [1, 80, sp.T]), riwaya: new ort.Tensor("int64", BigInt64Array.from([0n]), [1]) });
  return Float32Array.from(Object.values(out)[0].data);
}
async function on(m, port) {
  if (m.t === "load") {
    ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = m.wasm; ort.env.wasm.wasmPaths = { mjs: mjs || new URL("ort-wasm-simd-threaded.mjs", import.meta.url).href };
    sess = await ort.InferenceSession.create(new Uint8Array(m.model), { executionProviders: ["wasm"] }); return port.postMessage({ i: m.i });
  }
  if (m.pcm) { sp = E.spectrum(m.pcm); id = m.id; } // shu bo‘lakning spektri: keyingi balandliklarda qayta hisoblanmaydi
  if (m.id !== id) throw new Error("id");
  const t = performance.now(), lp = await hear(m.k); port.postMessage({ i: m.i, lp, ms: performance.now() - t }, [lp.buffer]);
}
onmessage = ({ data }) => { // asosiy sahifa fon jarayoni bilan to‘g‘ridan-to‘g‘ri aloqa ochib beradi
  const port = data.port; mjs = data.mjs; let chain = Promise.resolve();
  port.onmessage = ({ data: m }) => { chain = chain.then(() => on(m, port)).catch((e) => port.postMessage({ i: m.i, err: String(e && e.message || e) })); };
};
