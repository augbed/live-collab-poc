import { useEffect, useState } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useCollabEditor } from "../hooks/useCollabEditor";

const STATUS = {
  connecting: {
    label: "Connecting…",
    colorClass: "bg-yellow-100 text-yellow-700",
  },
  connected: {
    label: "Connected",
    colorClass: "bg-green-100 text-green-700",
  },
  disconnected: {
    label: "Disconnected",
    colorClass: "bg-red-100 text-red-600",
  },
};

export default function EditDocument() {
  const { docId } = useParams({ from: "/documents/$docId" });
  const navigate = useNavigate();
  const [docName, setDocName] = useState<string>("");
  const { content, status, onChange } = useCollabEditor(docId);

  useEffect(() => {
    fetch(`/api/documents/${docId}`)
      .then((r) => r.json())
      .then((d) => setDocName(d.name))
      .catch(() => setDocName("Untitled"));
  }, [docId]);

  return (
    <div className="max-w-3xl mx-auto py-20">
      <div className="flex items-center justify-between mb-8">
        <button
          onClick={() => navigate({ to: "/" })}
          className="text-sm text-gray-500 hover:text-gray-900"
        >
          Back
        </button>
        <h1 className="text-2xl font-bold">{docName}</h1>
        <span
          className={`text-xs font-medium px-2 py-1 rounded-full ${STATUS[status].colorClass}`}
        >
          {STATUS[status].label}
        </span>
      </div>
      <textarea
        className="w-full h-[70vh] p-4 border border-gray-200 rounded-lg text-sm font-mono resize-none focus:outline-none focus:ring-2 focus:ring-gray-900"
        value={content}
        onChange={(e) => onChange(e.target.value)}
        disabled={status === "disconnected"}
        placeholder="Start typing…"
      />
    </div>
  );
}
