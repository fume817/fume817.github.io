//会話内容を引数で受け取り保存と出力
import { openDB } from "https://cdn.jsdelivr.net/npm/idb@8.0.3/+esm";

//--------自身の情報を保存するDB----------

export const MyDB = openDB("MyDB", 1, {
  upgrade(db) {
    //自分の名前とPeerIDを保存するDB
    const store = db.createObjectStore("MyDB", {
      keyPath: "id",
      autoIncrement: true,
    });
    store.createIndex("peerId", "peerId", { unique: true });

    //パスワード関係のアルゴリズムとハッシュの保存DB
    db.createObjectStore("pass");

    //秘密鍵と公開鍵の保存
    db.createObjectStore("Key");
  }
});

//--------過去に会話した相手の名簿DB----------

//相手の表示名と紐ついているPeerIDを保存する
//companion・・・相手とかの意味
const companionDB = openDB("companionDB", 1, {
  upgrade(db) {
    const store = db.createObjectStore("companion", {
      keyPath: "id",
      autoIncrement: true,
    });
    store.createIndex("peerId", "peerId", { unique: true });
    store.createIndex("lastChatAT", "lastChatAT");
  },
});

//相手の一覧を、最終会話日時が新しい順に取得する
export async function getCompanions() {
  const db = await companionDB;
  const list = await db.getAll("companion");
  return list.sort((a, b) => (b.lastChatAT ?? 0) - (a.lastChatAT ?? 0));
}

//登録するオブジェクト(ユーザー名,peerID)
//相手を名簿に保存する。もういる相手なら、名前を更新する
export async function addCompanion(name, peerId) {
  const db = await companionDB;
  if (!peerId) return;

  const saved = await db.getFromIndex("companion", "peerId", peerId);
  if (saved) {
    saved.name = name;
    return db.put("companion", saved);
  }
  return db.add("companion", { name, peerId });
}
//最終チャット日時を更新する関数
export async function addTime(peerid) {
  const db = await companionDB;
  const companion = await db.getFromIndex("companion", "peerId", peerid);
  if (companion) {
    companion.lastChatAT = Date.now();
    await db.put("companion", companion);
  }
}

export async function saveMyInfo(name, peerId) {
  const DB = await MyDB;
  await DB.put("MyDB", { id: 1, name, peerId });
}
export async function getMyInfo() {
  const DB = await MyDB;
  return DB.get("MyDB", 1);
}
export async function isRegistered() {
  const DB = await MyDB;
  return !!(await DB.get("MyDB", 1)) && !!(await DB.get("pass", "pin"));
}

//----------相手とのチャット履歴のDB----------

//チャット内容とユーザーを紐付けるmapオブジェクトの形で
// DBsにcompanionIDをキーにしてDBを紐付けている
const chatDBs = new Map();
function getChatDB(companionId) {
  // exportしない = privateな内部関数
  if (!chatDBs.has(companionId)) {
    chatDBs.set(
      companionId,
      openDB(companionId + "_chatDB", 1, {
        upgrade(db) {
          db.createObjectStore("user", { keyPath: "id" });
          const store = db.createObjectStore("chats", {
            keyPath: "id",
            autoIncrement: true,
          });
          store.createIndex("type", "type");
        },
      }),
    );
  }
  return chatDBs.get(companionId);
}

//【 カラム】
//me 0 or 1
//type image or file or text
//content 実際の文章やファイルや画像や動画
//createdAt 作成日時
export async function addChat(companionId, chat) {
  const db = await getChatDB(companionId);
  //ミリ秒表示で可読的なフォーマットではないため表示時に変換
  return db.add("chats", { ...chat, createdAt: Date.now() }); //...で{}で受け取る中身を展開している
}
