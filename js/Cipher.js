//暗号化処理をまとめて書く
import * as db from "./db.js";


const ITERATIONS = 300000; // 反復回数
const SALTS_BYTES = 16; //saltの長さ
const HASH_BITS = 256; //ハッシュの長さ

// 全角数字を半角にそろえ、前後の空白を取る
const normalizePin = (pin) => pin.normalize("NFKC").trim();
// 6桁の数字かどうか
const isValidPin = (pin) =>
  typeof pin === "string" && /^[0-9]{6}$/.test(normalizePin(pin));

//ハッシュ生成
async function deriveHash(pin, salt, iterations) {
  const keyMaterial = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(normalizePin(pin)),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt, iterations, hash: "SHA-256" },
    keyMaterial,
    HASH_BITS
  );
  return new Uint8Array(bits);
}

// 登録：saltを作り、ハッシュ化して、salt・回数・ハッシュを保存する
export async function setPin(pin) {
  if (!isValidPin(pin)) {
    const err = new Error("6桁の数字を入力してください");
    err.name = "InvalidPinError"; //呼び出し側が、この名前を見て「パスワードの問題」と判別する
    throw err;
  }

  const salt = crypto.getRandomValues(new Uint8Array(SALTS_BYTES));
  const hash = await deriveHash(pin, salt, ITERATIONS);
  
  const DB = await db.MyDB;
  await DB.put(
    "pass",
    { algorithm: "PBKDF2-SHA256", iterations: ITERATIONS, salt, hash },
    "pin"
  );
}



// 照合：保存してある salt・回数で計算し直し、ハッシュが一致するか調べる
export async function verifyPin(pin) {
  if (!isValidPin(pin)) return false;

  const DB = await db.MyDB;
  const saved = await DB.get("pass", "pin");
  if (!saved) return false;

  const hash = await deriveHash(pin, saved.salt, saved.iterations);
  return (
    hash.length === saved.hash.length &&
    hash.every((b, i) => b === saved.hash[i])
  );
}


//-------PeerIDの作成登録-------------------------

const ID_VERSION = 1;      // PeerIDの作り方の版数（作り方を変えたら上げる）
const ID_HEX_LENGTH = 32;  // PeerIDに使う16進の桁数（32桁 = 128ビット）
const KEY_ALGORITHM = { name: "ECDSA", namedCurve: "P-256" };

// バイト列 → 16進文字列
const toHex = (bytes) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

// 公開鍵（spki形式のバイト列）→ PeerID
// 相手から受け取った公開鍵がそのIDのものか確かめるときにも、同じ関数を使う
export async function peerIdFromPublicKey(publicKeyBytes) {
  const digest = await crypto.subtle.digest("SHA-256", publicKeyBytes);
  return toHex(new Uint8Array(digest)).slice(0, ID_HEX_LENGTH);
}

// あれば返す、なければ作る（作り直すとPeerIDが変わるので、上書きはしない）
export async function getOrCreateIdentity() {
  const DB = await db.MyDB;

  const existing = await DB.get("Key", "me");
  if (existing) return { peerId: existing.peerId, publicKey: existing.publicKey };

  // 1. 鍵ペアを作る（秘密鍵は書き出し不可。公開鍵は常に書き出せる）
  const { publicKey, privateKey } = await crypto.subtle.generateKey(
    KEY_ALGORITHM,
    false,
    ["sign", "verify"]
  );

  // 2. 公開鍵をバイト列にして、3. ハッシュからPeerIDを作る
  const publicKeyBytes = new Uint8Array(
    await crypto.subtle.exportKey("spki", publicKey)
  );
  const peerId = await peerIdFromPublicKey(publicKeyBytes);

  // 4. 保存する（秘密鍵は CryptoKey のまま）
  try {
    await DB.add(
      "Key",
      { idVersion: ID_VERSION, peerId, publicKey: publicKeyBytes, privateKey },
      "me"
    );
  } catch (e) {
    // 二重クリックなどで、先に別の呼び出しが保存済みだった場合は、そちらを採用する
    if (e.name !== "ConstraintError") throw e;
    const saved = await DB.get("Key", "me");
    return { peerId: saved.peerId, publicKey: saved.publicKey };
  }
  return { peerId, publicKey: publicKeyBytes };
}