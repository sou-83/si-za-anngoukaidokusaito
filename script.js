// script.js - シーザー暗号 A/Bテスト版 (2025/12/03 修正版)

// ===================================
// 1. グローバル変数とDOM要素
// ===================================

// ★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★
// ★ ここにあなたのGoogle Apps ScriptのデプロイURLを入れてください ★
const GAS_ENDPOINT_URL = 'https://script.google.com/macros/s/AKfycbzLCOclCwJfKAEiU9sXCOARapG9si9I1_7zMepu_Tn9qZRfWirTDf77DEayp5RCQHorYA/exec'; 
// ★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★★

// ★制限時間（ミリ秒）を設定 (5分 = 300,000ミリ秒)★
const TIME_LIMIT_MS = 300000; 

let timerInterval = null; 
let totalElapsedTime = 0; 
let lastStartTime = 0;    
// let isPaused = false; // ★一時停止機能削除★

let timeoutHandle = null; // ★制限時間タイマーのID★

let attemptCount = 0;
const currentCiphertext = "KHOOR";
const currentCorrectAnswer = { plaintext: "HELLO" };

let assignedGroup = ""; 
let hintCount = 0;

let collectedData = {
    timeTaken: 0, 
    attempts: 0,
    status: "", // SOLVED, GIVE_UP, TIMEOUT
    assignedGroup: "",
    hintCount: 0,
    survey: {}
};

// HTML要素の取得
const startButton = document.getElementById('start-button');
const submitButton = document.getElementById('submit-button');
const giveupButton = document.getElementById('giveup-button');
const sendDataButton = document.getElementById('send-data-button');
const experimentScreen = document.getElementById('experiment-screen');
const surveyScreen = document.getElementById('survey-screen');
const ciphertextDisplay = document.getElementById('ciphertext-display');
const messageArea = document.getElementById('message-area');
const hintButton = document.getElementById('hint-button');
const hintDisplay = document.getElementById('hint-display');
const plaintextInput = document.getElementById('plaintext-input');
const timerDisplay = document.getElementById('timer-display');
// const pauseButton = document.getElementById('pause-button'); // ★一時停止機能削除★
const finalMessage = document.getElementById('final-message');
const personalDataDisplay = document.getElementById('personal-data-display');
const timeSpentDisplay = document.getElementById('time-spent');
const attemptsMadeDisplay = document.getElementById('attempts-made');
const groupAssignedDisplay = document.getElementById('group-assigned');
const hintsUsedDisplay = document.getElementById('hints-used');


// ===================================
// 2. 画面とタイマーの制御
// ===================================
function updateTimerDisplay() {
    // ★一時停止機能削除★ (isPausedチェックを削除)
    const currentTime = totalElapsedTime + (Date.now() - lastStartTime);
    const seconds = (currentTime / 1000).toFixed(2);
    timerDisplay.textContent = `${seconds} 秒`;
}

// ★一時停止機能削除★
// function togglePause() { ... }

function startExperiment() {
    document.getElementById('start-screen').style.display = 'none';
    experimentScreen.style.display = 'block';

    assignExperimentCondition();
    ciphertextDisplay.textContent = currentCiphertext;

    lastStartTime = Date.now();
    // isPaused = false; // ★一時停止機能削除★
    timerInterval = setInterval(updateTimerDisplay, 100);

    // ★制限時間タイマーを開始★
    timeoutHandle = setTimeout(() => {
        finishExperiment("TIMEOUT");
    }, TIME_LIMIT_MS);
}

function finishExperiment(finalStatus) {
    // ★制限時間タイマーを停止（重複呼び出し防止）★
    if (timeoutHandle) {
        clearTimeout(timeoutHandle);
        timeoutHandle = null;
    }

    // ★タイマーを停止（isPausedチェックを削除）★
    totalElapsedTime += (Date.now() - lastStartTime);
    clearInterval(timerInterval);

    const finalTime = totalElapsedTime / 1000;
    
    collectedData.timeTaken = finalTime.toFixed(2);
    collectedData.attempts = attemptCount + (finalStatus === "SOLVED" ? 1 : 0);
    collectedData.status = finalStatus;
    collectedData.assignedGroup = assignedGroup;
    collectedData.hintCount = hintCount;

    // ★終了時のメッセージをstatusに応じて変更★
    switch (finalStatus) {
        case "SOLVED":
            finalMessage.textContent = "✨ 見事、解読成功です！ ✨";
            finalMessage.style.color = '#28aa10';
            break;
        case "GIVE_UP":
            finalMessage.textContent = "チャレンジ終了：ご協力ありがとうございました。";
            finalMessage.style.color = '#dc3545';
            break;
        case "TIMEOUT":
            finalMessage.textContent = "⏳ 時間切れです ⏳ ご協力ありがとうございました。";
            finalMessage.style.color = '#f39c12';
            break;
        default:
            finalMessage.textContent = "チャレンジ終了：ご協力ありがとうございました。";
            finalMessage.style.color = '#555';
    }

    experimentScreen.style.display = 'none';
    surveyScreen.style.display = 'block';

    console.log("実験終了データ:", collectedData);
}

function handleSubmit() {
    // ★一時停止機能削除★ (isPausedチェックを削除)
    
    const submittedPlaintext = plaintextInput.value.toUpperCase().replace(/[^A-Z]/g, '');

    if (!submittedPlaintext) {
        messageArea.textContent = "元の文章を入力してください。";
        return;
    }

    const isCorrect = submittedPlaintext === currentCorrectAnswer.plaintext;

    if (!isCorrect) {
        attemptCount++;
        messageArea.textContent = `間違いです。再挑戦してください。 (試した回数: ${attemptCount})`;
    } else {
        messageArea.textContent = `正解！アンケートへ進んでください。`;
        finishExperiment("SOLVED"); // これにより制限時間タイマーも停止される
    }
}


// ===================================
// 3. ヒントと実験条件のロジック
// ===================================

// ★ヒントの文言を修正★
const HINT_MESSAGES = {
    A1: "【ヒント1】: アルファベットが、一定のルールで『ずれて』います。",
    A2: "【ヒント2】: 暗号文の最初の『K』は、元の文では『H』でした。",
    A3: "【ヒント3】: アルファベットを『3文字』ずらしています。", // 「(答え)」と具体例を削除
    B_DIRECT: "【ヒント】: アルファベットを『3文字』ずらしています。" // 「(答え)」と具体例を削除
};

function showHint() {
    hintCount++;
    hintDisplay.style.display = 'block';

    if (assignedGroup === 'A') {
        switch (hintCount) {
            case 1:
                hintDisplay.innerHTML = HINT_MESSAGES.A1;
                break;
            case 2:
                hintDisplay.innerHTML = HINT_MESSAGES.A1 + "<br>" + HINT_MESSAGES.A2;
                break;
            default:
                hintDisplay.innerHTML = HINT_MESSAGES.A1 + "<br>" + HINT_MESSAGES.A2 + "<br>" + HINT_MESSAGES.A3;
                hintButton.disabled = true;
                break;
        }
    } else {
        hintDisplay.innerHTML = HINT_MESSAGES.B_DIRECT;
        hintButton.disabled = true;
    }
}

function assignExperimentCondition() {
    if (Math.random() < 0.5) {
        assignedGroup = "A";
    } else {
        assignedGroup = "B";
    }
    console.log("割り当てられたグループ: ", assignedGroup);
}


// ===================================
// 4. 暗号ロジック (変更なし)
// ===================================
// (不要)


// ===================================
// 5. データ送信ロジック (変更なし)
// ===================================

function sendDataToServer() {
    const dataStatus = document.getElementById('data-status');
    
    const knowledge = document.querySelector('input[name="knowledge"]:checked');
    const difficulty = document.querySelector('input[name="difficulty"]:checked');
    const satisfaction = document.querySelector('input[name="satisfaction"]:checked');
    const accomplishment = document.querySelector('input[name="accomplishment"]:checked');
    
    if (!knowledge || !difficulty || !satisfaction || !accomplishment) {
        dataStatus.textContent = "⚠️ アンケートのすべての項目に回答してください。";
        return;
    }

    if (GAS_ENDPOINT_URL === '' || GAS_ENDPOINT_URL.includes('YOUR_DEPLOY_ID')) {
         dataStatus.textContent = "⚠️ (開発者へ) JavaScriptのGAS_ENDPOINT_URLが設定されていません。";
         return;
    }

    dataStatus.textContent = "データを送信中...";
    sendDataButton.disabled = true;
    
    collectedData.survey = { 
        knowledge: knowledge.value,
        difficulty: difficulty.value, 
        satisfaction: satisfaction.value,
        accomplishment: accomplishment.value
    };

    const formData = new FormData();
    formData.append('timeTaken', collectedData.timeTaken);
    formData.append('attempts', collectedData.attempts);
    formData.append('status', collectedData.status);
    formData.append('assignedGroup', collectedData.assignedGroup);
    formData.append('hintCount', collectedData.hintCount);
    formData.append('survey', JSON.stringify(collectedData.survey));
    
    fetch(GAS_ENDPOINT_URL, {
        method: 'POST',
        body: formData   
    })
    .then(response => response.text())
    .then(data => {
        console.log("GAS Response:", data);
        if (data.includes("Success")) {
             dataStatus.textContent = "✅ データ送信が完了しました！ご協力ありがとうございました。";
             showPersonalData();
        } else {
            throw new Error("GAS reported failure: " + data);
        }
    })
    .catch(error => {
        dataStatus.textContent = "⚠️ 通信エラーが発生しました。もう一度お試しください。";
        dataStatus.style.color = "red";
        sendDataButton.disabled = false;
        console.error('Fetch Error:', error);
        showPersonalData(); 
    });
}

function showPersonalData() {
    personalDataDisplay.style.display = 'block';
    timeSpentDisplay.textContent = `▶︎ かかった総時間: ${collectedData.timeTaken} 秒`;
    attemptsMadeDisplay.textContent = `▶︎ 提出した試行回数: ${collectedData.attempts} 回`;
    groupAssignedDisplay.textContent = `▶︎ あなたのグループ: ${collectedData.assignedGroup === 'A' ? 'A (段階的ヒント)' : 'B (直接ヒント)'}`;
    hintsUsedDisplay.textContent = `▶︎ ヒント閲覧回数: ${collectedData.hintCount} 回`;
}


// ===================================
// 6. イベントリスナー
// ===================================

startButton.addEventListener('click', startExperiment);
submitButton.addEventListener('click', handleSubmit);
// pauseButton.addEventListener('click', togglePause); // ★一時停止機能削除★
hintButton.addEventListener('click', showHint);

giveupButton.addEventListener('click', () => {
    if (confirm("本当にギブアップしますか？その時点でチャレンジは終了します。")) {
        finishExperiment("GIVE_UP"); // これにより制限時間タイマーも停止される
    }
});

sendDataButton.addEventListener('click', () => {
    if (confirm("研究データを送信します。よろしいですか？")) {
        sendDataToServer();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const accordionButtons = document.querySelectorAll('.accordion-header');
    accordionButtons.forEach(button => {
        if (button.id === 'rule-accordion-button') {
            const content = button.nextElementSibling;
            content.classList.add('open');
        }
        button.addEventListener('click', () => {
            const content = button.nextElementSibling;
            content.classList.contains('open') ? content.classList.remove('open') : content.classList.add('open');
        });
    });
});

plaintextInput.addEventListener('input', (e) => {
    e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, '');
});