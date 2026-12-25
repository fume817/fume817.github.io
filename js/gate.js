//全体の動きを追って動かす
//通信の呼び出し
//会話の保存
//会話の取り出しと表示
//ステータスの切り替え
// event.preventDefault(); // デフォルトの動き（リンク移動）を無効化
import * as Cipher from "./Cipher.js";
import * as db from "./db.js";
//DOMの取得
const username = document.getElementById("username");
const password = document.getElementById("password");
const buttonName = document.getElementById("nextButtonName");
const buttonPass = document.getElementById("nextButtonPassword");
const confirmButton = document.getElementById("confirmButton");
const startChatButton = document.getElementById("startChatButton");
const formAlert = document.getElementById("alert");
//ロック画面
const lockPin = document.getElementById("lockPin");
const unlockButton = document.getElementById("unlockButton");
const lockAlert = document.getElementById("lockAlert");
//画面の切り替え用
const registerBox = document.getElementById("register");
const lockScreen = document.getElementById("lockScreen");
const errorBox = document.getElementById("errorMessage");
const errorText = document.getElementById("errorText");

// 登録画面の警告文を表示する
// ※showStep は警告文を消すので、画面を切り替えるときは showStep のあとに呼ぶこと
function showAlert(msg) {
  formAlert.textContent = msg;
  formAlert.classList.add("active");
}

// 表示する画面を1つだけ選ぶ（"register" / "lock" / "error"）
// errorのときだけ、第2引数の文言を表示する
function showScreen(name, msg) {
  registerBox.classList.toggle("active", name === "register");
  lockScreen.classList.toggle("active", name === "lock");
  errorBox.classList.toggle("active", name === "error");
  if (msg) errorText.textContent = msg;
}

//パスワードのやつ
let isVisible = false;

//起動時の処理：どの画面を出すかを決める
async function init() {
  if (!storageOk) {
    showScreen("error", "このブラウザでは使えないようです");
    return;
  }
  try {
    if (await db.isRegistered()) {
      showScreen("lock");
    } else {
      showStep(getStep()); //先に正しいステップを選んでから、画面を表示する
      showScreen("register");
    }
  } catch (e) {
    //idbが使えない、古いDBが残っている、など
    console.error(e);
    showScreen("error", "データの読み込みに失敗しました。ページを再読み込みしてください");
  }
}
document.addEventListener("DOMContentLoaded", init);

function storageAvailable(type) {
  try {
    var storage = window[type],
      x = "__storage_test__";
    storage.setItem(x, x);
    storage.removeItem(x);
    return true;
  } catch (e) {
    return (
      e instanceof DOMException &&
      (e.code === 22 ||
        e.code === 1014 ||
        e.name === "QuotaExceededError" ||
        e.name === "NS_ERROR_DOM_QUOTA_REACHED") &&
      storage.length !== 0
    );
  }
}

const storageOk = storageAvailable("sessionStorage"); //結果は init で使う

let usertmp = sessionStorage;
const LAST_STEP = 4;
const getStep = () => Number(sessionStorage.getItem("currentStep")); // 未保存(null)は0になる

// 保存済みの値を入力欄に戻す（保存がなければ空にする）
const restoreInput = (el, key) => {
  el.value = usertmp.getItem(key) ?? "";
};

//ステップを保存する関数
function showStep(n) {
  formAlert.classList.remove("active");
  n = Math.min(Math.max(n, 0), LAST_STEP);
  sessionStorage.setItem("currentStep", n);
  document
    .querySelectorAll(".step-container")
    .forEach((el) => el.classList.remove("active"));
  document.getElementById(`step-${n}`).classList.add("active");

  if (n === 1) restoreInput(username, "username");
  if (n === 2) {
    password.type = "password";
    restoreInput(password, "password");
  }

  if (n === 3) {
    isVisible = false;
    renderConfirm();
  }
}

//次へボタンを押したときの共通処理
document.querySelectorAll(".nextBtn").forEach((btn) => {
  btn.addEventListener("click", () => {
    showStep(getStep() + 1);
  });
});

//戻るボタンを押したときの共通処理
document.querySelectorAll(".buckBtn").forEach((btn) => {
  btn.addEventListener("click", () => {
    showStep(getStep() - 1);
  });
});

//名前の一時保存処理
buttonName.addEventListener("click", () => {
  if (!username.value) {
    showAlert("名前を入力してください");
  } else {
    usertmp.setItem("username", username.value);
    showStep(getStep() + 1);
  }
});

//パスワードの一時保存処理
buttonPass.addEventListener("click", () => {
  if (!password.value) {
    showAlert("パスワードを入力してください");
  } else if (!/^\d{6}$/.test(password.value)) {
    //正規表現で
    showAlert("パスワードは6桁の数字で入力してください");
  } else {
    usertmp.setItem("password", password.value);
    showStep(getStep() + 1);
  }
  //のちに二回入力と確認とか？
});

//確認画面の表示

const usernameDisplay = document.getElementById("usernameDisplay");
const passwordDisplay = document.getElementById("passwordDisplay");

function renderConfirm() {
  const nameDisplay = sessionStorage.getItem("username") ?? "";
  const passDisplay = sessionStorage.getItem("password") ?? ""; // ?? で未保存でも落ちない
  usernameDisplay.textContent = nameDisplay;
  passwordDisplay.textContent = isVisible
    ? passDisplay
    : "●".repeat(passDisplay.length);
}

document.getElementById("show").addEventListener("click", () => {
  isVisible = !isVisible;
  renderConfirm();
});

//ユーザー登録処理
//idbへの名前、パスワードのハッシュ、パスワードのハッシュ関数、salt、PeerID、公開鍵、秘密鍵

//パスワード入力制限（数字のみ・6文字上限）。登録画面とロック画面の両方に付ける
const limitToDigits = (el) =>
  el.addEventListener("input", () => {
    el.value = el.value.replace(/\D/g, "").slice(0, 6); //大文字にすると否定表現
  });
limitToDigits(password);
limitToDigits(lockPin);

//仮表示切り替え

document.getElementById("showPassword").addEventListener("click", () => {
  password.type = password.type === "password" ? "text" : "password";
});

//登録ボタン押下時の動き

confirmButton.addEventListener("click", async () => {
  try {
    await Cipher.setPin(usertmp.getItem("password"));
    const { peerId } = await Cipher.getOrCreateIdentity();
    await db.saveMyInfo(usertmp.getItem("username"), peerId);
    usertmp.removeItem("password");
    usertmp.removeItem("username");
    password.value = "";
    usertmp.setItem("unlocked", "1"); //登録直後は、ロック解除済みとして扱う
    showStep(getStep() + 1);
  } catch (e) {
    if (e.name === "InvalidPinError") {
      //パスワードが6桁の数字ではなかった → パスワードの登録画面（step-2）へ戻す
      usertmp.removeItem("password");
      password.value = "";
      showStep(2);
      showAlert("パスワードは6桁の数字で入力してください"); //showStep のあとに出す
    } else {
      //DBなど、パスワード以外の失敗は、その場にとどまって知らせる
      console.error(e);
      showAlert("登録に失敗しました。もう一度お試しください");
    }
  }
});

//チャット開始ボタン（登録直後）
startChatButton.addEventListener("click", () => {
  location.href = "chat.html";
});

//ロック画面の「開く」ボタン
unlockButton.addEventListener("click", async () => {
  lockAlert.classList.remove("active");
  try {
    if (await Cipher.verifyPin(lockPin.value)) {
      usertmp.setItem("unlocked", "1"); //chat.html 側で、解除済みかを確認する印
      location.href = "chat.html";
    } else {
      lockPin.value = "";
      lockAlert.textContent = "パスワードが違います";
      lockAlert.classList.add("active");
    }
  } catch (e) {
    console.error(e);
    lockAlert.textContent = "エラーが発生しました";
    lockAlert.classList.add("active");
  }
});
