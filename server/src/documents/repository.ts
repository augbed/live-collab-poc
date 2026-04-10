import { Document } from "../../../common/document";
let documents: Document[] = [];

export function getAllDocuments() {
  return documents;
}

export function getDocumentByID(id: string) {
  return documents.find((d) => d.id === id);
}

export function createDocument(document: Document) {
  documents.push(document);
}

export function updateDocument(document: Document) {
  documents = documents.map((d) => {
    if (d.id !== document.id) return d;
    return document;
  });
}

export function deleteDocumentByID(id: string) {
  documents = documents.filter((d) => d.id !== id);
}
