import "./index.css";
import { createRoot } from "react-dom/client";
import Documents from "./pages/Documents";

function App() {
  return <Documents />;
}

createRoot(document.getElementById("app")!).render(<App />);
