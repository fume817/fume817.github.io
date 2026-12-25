//uiから画面の処理を引っ張ってくる
import * as db from "./db.js";
import * as ui from "./ui.js";
import * as chat from "./chat.js";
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
            document.getElementById("chat-name").textContent = peerId;
            ui.showState("chat-container");
        });
        //文字が届いたら表示する
        chat.setOnMessage((text) => ui.renderMessage(text, false));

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
                input.value = "";
            }
        });
    } catch (e) {
        //エラー画面を出す
        console.error(e);
    }
}
init();

