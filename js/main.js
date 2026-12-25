//uiから画面の処理を引っ張ってくる
import * as db from "./db.js";
import * as ui from "./ui.js";
import * as chat from "./chat.js";
//今話している相手のID
let currentPeerId = null;

//文字を保存して、最終会話日時を更新する（meは自分なら1、相手なら0）
async function saveMessage(peerId, me, text) {
    await db.addChat(peerId, { me, type: "text", content: text });
    await db.addTime(peerId);
    ui.renderCompanions(await db.getCompanions());
}
async function init() {
    try {
        //ログイン状態か確認
        const ok =
            sessionStorage.getItem("unlocked") === "1" && (await db.isRegistered());

        //未ログインなら index.html へ
        if (!ok) {
            location.replace("index.html");
            return;
        }
        //相手の一覧をサイドバーに表示
        const companions = await db.getCompanions();
        ui.renderCompanions(companions);

        // 自分のIDを表示
        const myInfo = await db.getMyInfo();
        document.getElementById("own-id").textContent = myInfo.peerId;

        //PeerJSを起動
        //つながったら、チャット画面にする
        chat.setOnConnected((peerId) => {
            currentPeerId = peerId;
            document.getElementById("chat-name").textContent = peerId;
            ui.showState("chat-container");
            chat.sendName(myInfo.name);
        });

        //相手の名前が届いたら、表示して名簿に保存する
        chat.setOnName(async (name, peerId) => {
            document.getElementById("chat-name").textContent = name;
            await db.addCompanion(name, peerId);
            ui.renderCompanions(await db.getCompanions());
        });

        //文字が届いたら表示して保存する
        chat.setOnMessage((text, peerId) => {
            ui.renderMessage(text, false);
            saveMessage(peerId, 0, text);
        });

        chat.startPeer(myInfo.peerId);

        //接続ボタン
        document.getElementById("connect-button").addEventListener("click", () => {
            const peerId = document.getElementById("peer-id-input").value.trim();
            if (!peerId) return;
            chat.connectTo(peerId);
        });

        //送信ボタン
        document.getElementById("send-button").addEventListener("click", () => {
            const input = document.getElementById("message-input");
            if (!input.value) return;
            if (chat.sendMessage(input.value)) {
                ui.renderMessage(input.value, true);
                saveMessage(currentPeerId, 1, input.value);
                input.value = "";
            }
        });
    } catch (e) {
        //エラー画面を出す
        console.error(e);
    }
}
init();

