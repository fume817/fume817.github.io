//uiから画面の処理を引っ張ってくる
import * as db from "./db.js";
import * as ui from "./ui.js";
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
  } catch (e) {
    //エラー画面を出す
    console.error(e);
  }
}
init();

