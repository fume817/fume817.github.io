//画面の動き、UI関係のjs
// 自分のPeerIDを表示する
export function showOwnId(peerId) {
  document.getElementById("own-id").textContent = peerId;
}
//相手の一覧をサイドバーに並べる
export function renderCompanions(list) {
  const area = document.getElementById("chat-user");
  area.replaceChildren(); //前の表示を空にする

  for (const companion of list) {
    const row = document.createElement("div");
    const icon = document.createElement("span");
    const name = document.createElement("span");
    const time = document.createElement("span");

    icon.textContent = [...companion.name][0]; //名前の頭文字
    name.textContent = companion.name;
    time.textContent = companion.lastChatAT
      ? new Date(companion.lastChatAT).toLocaleString("ja-JP")
      : "会話なし";

    row.append(icon, name, time);
    area.append(row);
  }
}