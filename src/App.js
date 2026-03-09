import { useState, useRef, useEffect, useCallback } from "react";

const formatCurrency = (n) => `$${parseFloat(n || 0).toFixed(2)}`;

export default function App() {
  const [items, setItems] = useState([]);
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [qty, setQty] = useState("1");
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState("");
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const nameRef = useRef(null);
  const detectorActive = useRef(false);

  const stopCamera = useCallback(() => {
    detectorActive.current = false;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    setScanning(false);
  }, []);

  const startScan = useCallback(async () => {
    setError("");
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError("Camera not supported in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" } }
      });
      streamRef.current = stream;
      setScanning(true);
    } catch (err) {
      if (err.name === "NotAllowedError") {
        setError("Camera permission denied. Please allow camera access in your browser settings.");
      } else if (err.name === "NotFoundError") {
        setError("No camera found on this device.");
      } else {
        setError(`Camera error: ${err.message}`);
      }
    }
  }, []);

  // Ask for camera on mount
  useEffect(() => {
    startScan();
  }, []);

  // Attach stream to video element once scanning = true
  useEffect(() => {
    if (!scanning || !videoRef.current || !streamRef.current) return;
    const video = videoRef.current;
    video.srcObject = streamRef.current;
    video.play().catch(() => {});

    if ("BarcodeDetector" in window) {
      const detector = new window.BarcodeDetector();
      detectorActive.current = true;
      const detect = async () => {
        if (!detectorActive.current) return;
        try {
          const codes = await detector.detect(video);
          if (codes.length > 0) {
            setName(codes[0].rawValue);
            stopCamera();
            setTimeout(() => nameRef.current?.focus(), 100);
            return;
          }
        } catch {}
        if (detectorActive.current) requestAnimationFrame(detect);
      };
      requestAnimationFrame(detect);
    }

    return () => { detectorActive.current = false; };
  }, [scanning]);

  const addItem = () => {
    if (!name.trim()) { setError("Please enter a product name."); return; }
    if (!price || isNaN(price) || +price <= 0) { setError("Please enter a valid price."); return; }
    if (!qty || isNaN(qty) || +qty <= 0) { setError("Please enter a valid quantity."); return; }
    setItems(prev => [...prev, { id: Date.now(), name: name.trim(), price: parseFloat(price), qty: parseInt(qty) }]);
    setName(""); setPrice(""); setQty("1"); setError("");
    setTimeout(() => startScan(), 100);
  };

  const removeItem = (id) => setItems(prev => prev.filter(i => i.id !== id));
  const total = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  return (
    <div style={{ maxWidth: 600, margin: "0 auto", padding: "24px 16px", fontFamily: "'Inter', system-ui, sans-serif", color: "#1a1a1a" }}>
      <h1 style={{ fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Product Scanner</h1>
      <p style={{ color: "#888", fontSize: 14, marginBottom: 24 }}>Scan or enter products to build your invoice.</p>

      {/* Input Card */}
      <div style={{ background: "#fff", border: "1px solid #e5e5e5", borderRadius: 12, padding: 20, marginBottom: 20 }}>
        {scanning ? (
          <div style={{ textAlign: "center" }}>
            <video ref={videoRef} style={{ width: "100%", borderRadius: 8, background: "#000" }} muted playsInline />
            <p style={{ fontSize: 13, color: "#888", margin: "10px 0 8px" }}>
              {"BarcodeDetector" in window
                ? "Point camera at a barcode to scan automatically."
                : "BarcodeDetector not supported — enter barcode/name manually."}
            </p>
            <button onClick={stopCamera} style={btnStyle("#f5f5f5", "#333")}>Enter manually instead</button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                ref={nameRef}
                value={name}
                onChange={e => setName(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addItem()}
                placeholder="Product name or barcode"
                style={inputStyle({ flex: 1 })}
              />
              <button onClick={startScan} title="Scan barcode" style={{ ...btnStyle("#f5f5f5", "#333"), padding: "10px 14px", fontSize: 18 }}>
                📷
              </button>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <input
                value={price}
                onChange={e => setPrice(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addItem()}
                placeholder="Price ($)"
                type="number"
                min="0"
                step="0.01"
                style={inputStyle({ flex: 1 })}
              />
              <input
                value={qty}
                onChange={e => setQty(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addItem()}
                placeholder="Qty"
                type="number"
                min="1"
                style={inputStyle({ width: 80 })}
              />
              <button onClick={addItem} style={btnStyle("#1a1a1a", "#fff")}>Add</button>
            </div>
          </div>
        )}
        {error && (
          <p style={{ color: "#e03", fontSize: 13, marginTop: 10, marginBottom: 0 }}>{error}</p>
        )}
      </div>

      {/* Item List */}
      {items.length > 0 ? (
        <div style={{ border: "1px solid #e5e5e5", borderRadius: 12, overflow: "hidden", marginBottom: 16 }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ background: "#fafafa", borderBottom: "1px solid #e5e5e5" }}>
                {["Product", "Price", "Qty", "Total", ""].map((h, i) => (
                  <th key={i} style={{ padding: "10px 14px", textAlign: i >= 1 ? "right" : "left", fontWeight: 600, color: "#555", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((item, idx) => (
                <tr key={item.id} style={{ borderBottom: idx < items.length - 1 ? "1px solid #f0f0f0" : "none" }}>
                  <td style={{ padding: "11px 14px", maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{item.name}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right", color: "#555" }}>{formatCurrency(item.price)}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right", color: "#555" }}>{item.qty}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right", fontWeight: 500 }}>{formatCurrency(item.price * item.qty)}</td>
                  <td style={{ padding: "11px 14px", textAlign: "right" }}>
                    <button onClick={() => removeItem(item.id)} style={{ background: "none", border: "none", cursor: "pointer", color: "#bbb", fontSize: 16, padding: 0, lineHeight: 1 }}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div style={{ textAlign: "center", padding: "32px 0", color: "#bbb", fontSize: 14 }}>No items yet. Add a product above.</div>
      )}

      {/* Total */}
      {items.length > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px", background: "#fafafa", border: "1px solid #e5e5e5", borderRadius: 12 }}>
          <div style={{ fontSize: 14, color: "#555" }}>{items.length} item{items.length !== 1 ? "s" : ""}</div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span style={{ fontSize: 18, fontWeight: 700 }}>Total: {formatCurrency(total)}</span>
            <button onClick={() => { setItems([]); setError(""); }} style={btnStyle("#f5f5f5", "#555")}>Clear all</button>
          </div>
        </div>
      )}
    </div>
  );
}

const inputStyle = (extra = {}) => ({
  border: "1px solid #e0e0e0",
  borderRadius: 8,
  padding: "10px 12px",
  fontSize: 14,
  outline: "none",
  background: "#fafafa",
  ...extra,
});

const btnStyle = (bg, color) => ({
  background: bg,
  color,
  border: "none",
  borderRadius: 8,
  padding: "10px 16px",
  fontSize: 14,
  fontWeight: 500,
  cursor: "pointer",
  whiteSpace: "nowrap",
});