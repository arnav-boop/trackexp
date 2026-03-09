import { useState, useRef, useEffect, useCallback } from "react";
import { BrowserMultiFormatReader } from "@zxing/browser";

const fmt = (n) => `${parseFloat(n || 0).toFixed(2)}`;

export default function App() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("1");
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");
  const videoRef = useRef(null);
  const readerRef = useRef(null);
  const nameRef = useRef(null);
  const priceRef = useRef(null);

  const stopCamera = useCallback(() => {
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    readerRef.current = null;
    setScanning(false);
  }, []);

  const startScan = useCallback(async () => {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setError("Camera not supported in this browser.");
      return;
    }
    try {
      // just check permission first
      await navigator.mediaDevices.getUserMedia({ video: true });
      setScanning(true);
    } catch (err) {
      if (err.name === "NotAllowedError") {
        setError("Camera permission denied. Please allow camera access.");
      } else {
        setError(`Camera error: ${err.message}`);
      }
    }
  }, []);

  useEffect(() => {
    startScan();
    return () => stopCamera();
  }, [startScan, stopCamera]);

  useEffect(() => {
    if (!scanning || !videoRef.current) return;
    const reader = new BrowserMultiFormatReader();
    readerRef.current = reader;

    reader.decodeFromVideoDevice(undefined, videoRef.current, (result, err) => {
      if (result) {
        setName(result.getText());
        stopCamera();
        setTimeout(() => priceRef.current?.focus(), 100);
      }
    }).catch((err) => {
      setError(`Scanner error: ${err.message}`);
      setScanning(false);
    });

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        videoRef.current.srcObject.getTracks().forEach((t) => t.stop());
        videoRef.current.srcObject = null;
      }
    };
  }, [scanning, stopCamera]);

  const addItem = () => {
    if (!name.trim()) { setError("Please enter a product name."); return; }
    if (!price || isNaN(price) || +price <= 0) { setError("Please enter a valid price."); return; }
    if (!qty || isNaN(qty) || +qty < 1) { setError("Please enter a valid quantity."); return; }
    setItems((prev) => [...prev, { id: Date.now(), name: name.trim(), price: parseFloat(price), qty: parseInt(qty) }]);
    setName(""); setPrice(""); setQty("1"); setError("");
    setTimeout(() => startScan(), 100);
  };

  const removeItem = (id) => setItems((prev) => prev.filter((i) => i.id !== id));
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  return (
    <div style={{ maxWidth: 560, margin: "0 auto", padding: "28px 16px", fontFamily: "system-ui, sans-serif", color: "#1a1a1a" }}>
      <h1 style={{ fontSize: 20, fontWeight: 700, margin: "0 0 4px" }}>🧾 Invoice Builder</h1>
      <p style={{ color: "#999", fontSize: 13, margin: "0 0 24px" }}>Scan or enter products to build your invoice.</p>

      <div style={{ background: "#fff", border: "1px solid #e8e8e8", borderRadius: 12, padding: 20, marginBottom: 20 }}>
        {scanning ? (
          <div style={{ textAlign: "center" }}>
            <video ref={videoRef} style={{ width: "100%", borderRadius: 8, background: "#000" }} muted playsInline />
            <p style={{ fontSize: 13, color: "#888", margin: "10px 0 8px" }}>Point camera at a barcode to scan.</p>
            <button onClick={stopCamera} style={btn("#f0f0f0", "#333")}>Enter manually</button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", gap: 8 }}>
              <input ref={nameRef} value={name} onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && priceRef.current?.focus()}
                placeholder="Product name or barcode" style={inp({ flex: 1 })} />
              <button onClick={startScan} title="Open camera" style={{ ...btn("#f0f0f0", "#333"), fontSize: 18, padding: "10px 14px" }}>📷</button>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input ref={priceRef} value={price} onChange={(e) => setPrice(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addItem()}
                placeholder="Price ($)" type="number" min="0" step="0.01" style={inp({ flex: 1 })} />
              <input value={qty} onChange={(e) => setQty(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addItem()}
                placeholder="Qty" type="number" min="1" style={inp({ width: 80 })} />
              <button onClick={addItem} style={btn("#1a1a1a", "#fff")}>Add</button>
            </div>
          </div>
        )}
        {error && <p style={{ color: "#c00", fontSize: 13, marginTop: 10 }}>{error}</p>}
      </div>

      {items.length > 0 ? (
        <>
          <div style={{ border: "1px solid #e8e8e8", borderRadius: 12, overflow: "hidden", marginBottom: 16 }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
              <thead>
                <tr style={{ background: "#fafafa", borderBottom: "1px solid #ececec" }}>
                  {["Product", "Price", "Qty", "Total", ""].map((h, i) => (
                    <th key={i} style={{ padding: "10px 12px", textAlign: i === 0 ? "left" : "right", fontWeight: 600, color: "#666", fontSize: 12 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.map((item, idx) => (
                  <tr key={item.id} style={{ borderBottom: idx < items.length - 1 ? "1px solid #f2f2f2" : "none" }}>
                    <td style={{ padding: "10px 12px", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.name}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#555" }}>{fmt(item.price)}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", color: "#555" }}>{item.qty}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right", fontWeight: 600 }}>{fmt(item.price * item.qty)}</td>
                    <td style={{ padding: "10px 12px", textAlign: "right" }}>
                      <button onClick={() => removeItem(item.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#ccc", fontSize: 15 }}>✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px", background: "#fafafa", border: "1px solid #e8e8e8", borderRadius: 12 }}>
            <span style={{ fontSize: 13, color: "#888" }}>{items.length} item{items.length !== 1 ? "s" : ""}</span>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ fontSize: 20, fontWeight: 700 }}>Total: {fmt(total)}</span>
              <button onClick={() => setItems([])} style={btn("#f0f0f0", "#555")}>Clear</button>
            </div>
          </div>
        </>
      ) : (
        <div style={{ textAlign: "center", padding: "40px 0", color: "#ccc", fontSize: 14 }}>No items yet.</div>
      )}
    </div>
  );
}

const inp = (extra = {}) => ({ display: "block", width: "100%", boxSizing: "border-box", border: "1px solid #e0e0e0", borderRadius: 8, padding: "10px 12px", fontSize: 14, outline: "none", background: "#fafafa", ...extra });
const btn = (bg, color) => ({ background: bg, color, border: "none", borderRadius: 8, padding: "10px 16px", fontSize: 14, fontWeight: 500, cursor: "pointer", whiteSpace: "nowrap" });