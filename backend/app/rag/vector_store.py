import os
import math
import re
from typing import List, Dict, Any, Optional
from app.core.config import settings

class VectorStoreBase:
    """Abstract Vector Store Interface supporting ChromaDB & future PGVector migration."""
    def add_documents(self, documents: List[str], metadatas: List[Dict[str, Any]], ids: List[str]) -> None:
        raise NotImplementedError

    def similarity_search(
        self, 
        query: str, 
        filter_dict: Optional[Dict[str, Any]] = None, 
        top_k: int = 5
    ) -> List[Dict[str, Any]]:
        raise NotImplementedError

    def delete_documents(self, filter_dict: Dict[str, Any]) -> None:
        raise NotImplementedError

    def get_document_count(self) -> int:
        raise NotImplementedError



class FallbackMemoryVectorStore(VectorStoreBase):
    """
    In-memory TF-IDF cosine similarity vector store.
    Used when ChromaDB or API keys are unconfigured/offline.
    """
    def __init__(self):
        self.documents: List[Dict[str, Any]] = []

    def add_documents(self, documents: List[str], metadatas: List[Dict[str, Any]], ids: List[str]) -> None:
        for doc, meta, doc_id in zip(documents, metadatas, ids):
            # Remove duplicate if re-adding
            self.documents = [d for d in self.documents if d["id"] != doc_id]
            self.documents.append({
                "id": doc_id,
                "document": doc,
                "metadata": meta
            })

    def _tokenize(self, text: str) -> List[str]:
        return re.findall(r'\w+', text.lower())

    def _cosine_similarity(self, text1: str, text2: str) -> float:
        words1 = self._tokenize(text1)
        words2 = self._tokenize(text2)
        all_words = set(words1 + words2)
        if not all_words:
            return 0.0
        v1 = [words1.count(w) for w in all_words]
        v2 = [words2.count(w) for w in all_words]
        dot = sum(a * b for a, b in zip(v1, v2))
        mag1 = math.sqrt(sum(a * a for a in v1))
        mag2 = math.sqrt(sum(b * b for b in v2))
        if mag1 == 0 or mag2 == 0:
            return 0.0
        return dot / (mag1 * mag2)

    def similarity_search(
        self, 
        query: str, 
        filter_dict: Optional[Dict[str, Any]] = None, 
        top_k: int = 5
    ) -> List[Dict[str, Any]]:
        filtered_docs = self.documents
        if filter_dict:
            for k, v in filter_dict.items():
                filtered_docs = [d for d in filtered_docs if d["metadata"].get(k) == v]

        results = []
        for d in filtered_docs:
            score = self._cosine_similarity(query, d["document"])
            results.append({
                "id": d["id"],
                "content": d["document"],
                "metadata": d["metadata"],
                "score": round(score, 4)
            })

        results.sort(key=lambda x: x["score"], reverse=True)
        return results[:top_k]

    def delete_documents(self, filter_dict: Dict[str, Any]) -> None:
        new_docs = []
        for d in self.documents:
            match = True
            for k, v in filter_dict.items():
                if d["metadata"].get(k) != v:
                    match = False
                    break
            if not match:
                new_docs.append(d)
        self.documents = new_docs

    def get_document_count(self) -> int:
        return len(self.documents)


class ChromaVectorStore(VectorStoreBase):
    """
    ChromaDB Vector Store Implementation storing metadata:
    {resume_id, user_id, page, section}
    """
    def __init__(self, collection_name: str = "resume_chunks"):
        self.collection_name = collection_name
        self.chroma_client = None
        self.collection = None
        self._init_chroma()

    def _init_chroma(self):
        try:
            import chromadb
            persist_dir = os.path.join(os.getcwd(), "chroma_db")
            os.makedirs(persist_dir, exist_ok=True)
            self.chroma_client = chromadb.PersistentClient(path=persist_dir)
            self.collection = self.chroma_client.get_or_create_collection(name=self.collection_name)
        except Exception as e:
            print(f"[RAG] ChromaDB initialization failed: {e}. Falling back to MemoryVectorStore.")
            self.collection = None

    def _format_where(self, filter_dict: Optional[Dict[str, Any]]) -> Optional[Dict[str, Any]]:
        if not filter_dict:
            return None
        if len(filter_dict) == 1:
            return filter_dict
        return {"$and": [{k: v} for k, v in filter_dict.items()]}

    def add_documents(self, documents: List[str], metadatas: List[Dict[str, Any]], ids: List[str]) -> None:
        if self.collection is not None:
            try:
                self.collection.add(
                    documents=documents,
                    metadatas=metadatas,
                    ids=ids
                )
                return
            except Exception as e:
                print(f"[RAG] ChromaDB add_documents failed: {e}")
        _fallback_store.add_documents(documents, metadatas, ids)

    def similarity_search(
        self, 
        query: str, 
        filter_dict: Optional[Dict[str, Any]] = None, 
        top_k: int = 5
    ) -> List[Dict[str, Any]]:
        if self.collection is not None:
            try:
                where_clause = self._format_where(filter_dict)
                res = self.collection.query(
                    query_texts=[query],
                    n_results=top_k,
                    where=where_clause
                )
                output = []
                if res and "documents" in res and res["documents"]:
                    docs = res["documents"][0]
                    metas = res["metadatas"][0] if "metadatas" in res else [{}] * len(docs)
                    ids = res["ids"][0] if "ids" in res else [""] * len(docs)
                    distances = res["distances"][0] if "distances" in res and res["distances"] else [0.0] * len(docs)
                    
                    for doc, meta, doc_id, dist in zip(docs, metas, ids, distances):
                        score = round(max(0.0, 1.0 - (dist / 2.0)), 4)
                        output.append({
                            "id": doc_id,
                            "content": doc,
                            "metadata": meta,
                            "score": score
                        })
                return output
            except Exception as e:
                print(f"[RAG] ChromaDB similarity_search failed: {e}")
        
        return _fallback_store.similarity_search(query, filter_dict, top_k)

    def delete_documents(self, filter_dict: Dict[str, Any]) -> None:
        if self.collection is not None:
            try:
                where_clause = self._format_where(filter_dict)
                self.collection.delete(where=where_clause)
            except Exception as e:
                print(f"[RAG] ChromaDB delete_documents failed: {e}")
        _fallback_store.delete_documents(filter_dict)

    def get_document_count(self) -> int:
        if self.collection is not None:
            try:
                return self.collection.count()
            except Exception:
                pass
        return _fallback_store.get_document_count()


# Global instances
_fallback_store = FallbackMemoryVectorStore()
vector_store = ChromaVectorStore()
