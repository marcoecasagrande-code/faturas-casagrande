#!/usr/bin/env python3
"""Adiciona contas cifradas à caixa de entrada do app (inbox/contas.json).

Uso: INBOX_KEY=<chave do app> python3 tools/inbox-add.py '<json>'
<json> é uma lista de objetos:
  {"origem": "<id da mensagem do Gmail>", "conta": "Copasa", "mes": "2026-12",
   "valor": 553.84, "venc": "2026-12-30", "anexo": {"id": "<id no Drive>", "n": "nome.pdf"}}
A chave fica só nas configurações da família no app; nunca grave a chave no repositório.
Nada é publicado em claro: o arquivo só tem id, iv e texto cifrado (AES-GCM)."""
import base64, hashlib, json, os, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

def b64e(b): return base64.urlsafe_b64encode(b).decode().rstrip("=")
def b64d(t): return base64.urlsafe_b64decode(t + "=" * (-len(t) % 4))

key = b64d(os.environ["INBOX_KEY"].strip())
arg = sys.argv[1]
novos = json.load(open(arg[1:])) if arg.startswith("@") else json.loads(arg)
caminho = os.path.join(os.path.dirname(__file__), "..", "inbox", "contas.json")
lista = json.load(open(caminho)) if os.path.exists(caminho) else []
ids = {x["id"] for x in lista}
add = 0
for o in novos:
    origem = o.pop("origem")
    i = hashlib.sha256(("contas:" + origem).encode()).hexdigest()[:20]
    if i in ids: continue
    iv = os.urandom(12)
    ct = AESGCM(key).encrypt(iv, json.dumps(o, ensure_ascii=False).encode(), None)
    lista.append({"id": i, "iv": b64e(iv), "ct": b64e(ct)}); ids.add(i); add += 1
json.dump(lista, open(caminho, "w"), separators=(",", ":"))
print(f"{add} conta(s) adicionada(s); {len(lista)} no total")
