import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { listDocuments, deleteDocument } from "../api/documents";
import { Document } from "../../../common/document";
import CreateDocumentModal from "../components/CreateDocumentModal";

export default function Documents() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState<Document[] | null>(null);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    listDocuments()
      .then((docs) =>
        setDocuments(
          docs.sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
          ),
        ),
      )
      .catch((error) => setError(error));
  }, []);

  return (
    <div className="max-w-3xl mx-auto py-20">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">Documents</h1>
        <button
          className="p-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-500"
          onClick={() => setShowModal(true)}
        >
          Create document
        </button>
      </div>

      {showModal && (
        <CreateDocumentModal
          onClose={() => setShowModal(false)}
          onCreated={(doc) => {
            setDocuments((prev) => (prev ? [doc, ...prev] : [doc]));
            setShowModal(false);
          }}
        />
      )}

      <div className="space-y-2">
        {!documents && !error && (
          <p className="text-gray-400 text-sm">Loading...</p>
        )}
        {error && (
          <div className="flex justify-center">
            <p className="text-red-500 text-xl text-sm">
              Failed to load documents.
            </p>
          </div>
        )}
        {documents?.length === 0 && (
          <p className="text-gray-400 text-sm">
            No documents yet. Create one above.
          </p>
        )}
        {documents?.map((document) => (
          <div
            key={document.id}
            className="flex items-center justify-between p-4 bg-white rounded-lg border border-gray-200"
          >
            <button
              className="text-left flex-1 min-w-0"
              onClick={() => navigate({ to: "/documents/$docId", params: { docId: document.id } })}
            >
              <div className="font-medium text-gray-900">{document.name}</div>
              <div className="text-xs text-gray-400">
                {new Date(document.updatedAt).toLocaleDateString()}
              </div>
            </button>
            <button
              className="text-red-400 hover:text-red-600 text-sm"
              onClick={() =>
                deleteDocument(document.id).then(() =>
                  setDocuments((prev) => prev?.filter((d) => d.id !== document.id) ?? prev)
                )
              }
            >
              Delete
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
