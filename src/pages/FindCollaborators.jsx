import { useEffect, useRef, useState } from "react";
import io from "socket.io-client";
import useAuth from "../context/AuthContext";

// Connect socket
const socket = io("http://localhost:5000");

export default function CollabCanvas({ projectId: propProjectId }) {
  const canvasRef = useRef(null);
  const drawing = useRef(false);
  const { user } = useAuth();

  const [color, setColor] = useState("#000000");
  const [brushSize, setBrushSize] = useState(3);

  const userName =
    user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Anonymous";

  // =========================
  // CANVAS LOGIC
  // =========================
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    canvas.width = 900;
    canvas.height = 500;

    if (propProjectId) {
      socket.emit("joinProject", { projectId: propProjectId, userName });
    }

    socket.on("draw", ({ x0, y0, x1, y1, color, brushSize }) => {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.strokeStyle = color;
      ctx.lineWidth = brushSize;
      ctx.lineCap = "round";
      ctx.stroke();
    });

    socket.on("clearCanvas", () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    });

    const start = (e) => { drawing.current = true; draw(e); };
    const end = () => { drawing.current = false; ctx.beginPath(); };
    const draw = (e) => {
      if (!drawing.current) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      ctx.lineWidth = brushSize;
      ctx.lineCap = "round";
      ctx.strokeStyle = color;
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x, y);
      if (propProjectId) {
        socket.emit("draw", { projectId: propProjectId, x0: x, y0: y, x1: x, y1: y, color, brushSize });
      }
    };

    canvas.addEventListener("mousedown", start);
    canvas.addEventListener("mouseup", end);
    canvas.addEventListener("mousemove", draw);

    return () => {
      canvas.removeEventListener("mousedown", start);
      canvas.removeEventListener("mouseup", end);
      canvas.removeEventListener("mousemove", draw);
      socket.off("draw");
      socket.off("clearCanvas");
    };
  }, [color, brushSize, userName, propProjectId]);

  // =========================
  // DOWNLOAD CANVAS
  // =========================
  const handleDownload = () => {
    const canvas = canvasRef.current;
    const link = document.createElement("a");
    link.download = `canvas.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  };

  // =========================
  // RESET CANVAS
  // =========================
  const handleReset = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (propProjectId) {
      socket.emit("clearCanvas", { projectId: propProjectId });
    }
  };

  // =========================
  // RENDER
  // =========================
  return (
    <div className="p-6">
      <h2 className="text-xl font-bold mb-3">🎨 Live Collaboration Canvas</h2>
      <div className="flex gap-4 mb-4 items-center">
        <label>Color: <input type="color" value={color} onChange={e => setColor(e.target.value)} /></label>
        <label>Brush: <input type="range" min="1" max="20" value={brushSize} onChange={e => setBrushSize(Number(e.target.value))} /></label>
        <button onClick={handleDownload} className="bg-gray-800 text-white px-3 py-1 rounded">Download</button>
        <button onClick={handleReset} className="bg-red-600 text-white px-3 py-1 rounded">Reset</button>
      </div>
      <canvas ref={canvasRef} className="border rounded" style={{ cursor: "crosshair" }} />
    </div>
  );
}