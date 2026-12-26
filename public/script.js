// script.js：ブラウザに表示する画面を作るプログラム

// HTMLの表示先を取得する
const app = document.getElementById("app");

// サーバーからデータを取得・送信する共通処理
async function request(url, method = "GET", data = null) {
  const options = { method: method, headers: { "Content-Type": "application/json" } };
  if (data !== null) {
    options.body = JSON.stringify(data);
  }

  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || "通信に失敗しました。");
  }
  return result;
}

// 画面に表示する文字列を安全なHTML文字列に変換する
function safeText(value) {
  return String(value ?? "").replace(/[&<>"']/g, function (character) {
    const table = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return table[character];
  });
}

// 戻るボタンとトップ画面ボタンを作る
function makeNavigation(backAddress) {
  return `<p>
    <a href="${backAddress}">一つ前に戻る</a>
    <a href="#/">トップに戻る</a>
  </p>`;
}

// エラーが発生したときの表示
function showError(error) {
  app.innerHTML = `<h2>エラー</h2><p>${safeText(error.message)}</p>${makeNavigation("#/")}`;
}

// --------------------------------------------------
// トップ画面
// --------------------------------------------------
function showHome() {
  app.innerHTML = `
    <h2>利用するシステムを選択してください</h2>
    <ul>
      <li><a href="#/magical">マジカルミライテーマ曲早見システム</a></li>
      <li><a href="#/sotobo">外房線システム</a></li>
      <li><a href="#/tasks">タスク管理システム</a></li>
    </ul>`;
}

// --------------------------------------------------
// 1. マジカルミライテーマ曲早見システム
// --------------------------------------------------

// 年の一覧を表示する
async function showMagicalYears() {
  const years = await request("/api/magical-mirai");
  let html = "<h2>開催年を選択してください</h2><ul>";

  for (const item of years) {
    html += `<li><a href="#/magical/${item.year}">${item.year}年</a></li>`;
  }

  html += "</ul>" + makeNavigation("#/");
  app.innerHTML = html;
}

// 1曲分の表示を作る。YouTube URLがある場合はリンクにする
function makeSong(song) {
  if (!song || !song.title) {
    return "未登録";
  }
  if (song.youtubeUrl) {
    return `<a href="${safeText(song.youtubeUrl)}" target="_blank" rel="noopener noreferrer">${safeText(song.title)}</a>`;
  }
  return safeText(song.title);
}

// 選択した年の曲情報を表示する
async function showMagicalDetail(year) {
  const item = await request("/api/magical-mirai/" + year);
  let html = `<h2>${item.year}年 マジカルミライ</h2>`;
  html += `<section><h3>テーマソング</h3><p>${makeSong(item.themeSong)}</p></section>`;
  html += `<section><h3>グランプリ曲</h3><p>${makeSong(item.grandPrix)}</p></section>`;
  html += "<section><h3>セトリに入った曲</h3><ul>";

  if (item.setlist.length === 0) {
    html += "<li>未登録</li>";
  } else {
    for (const song of item.setlist) {
      html += `<li>${makeSong(song)}</li>`;
    }
  }

  html += "</ul></section>";
  html += makeNavigation("#/magical");
  app.innerHTML = html;
}

// --------------------------------------------------
// 2. 外房線システム
// --------------------------------------------------

// 駅の一覧を表示する
async function showStations() {
  const stations = await request("/api/sotobo");
  let html = "<h2>駅を選択してください</h2><ul>";

  for (const station of stations) {
    html += `<li><a href="#/sotobo/${station.id}">${safeText(station.number)} ${safeText(station.name)}駅</a></li>`;
  }

  html += "</ul>" + makeNavigation("#/");
  app.innerHTML = html;
}

// 選択した駅の時刻表を表示する
async function showStationDetail(id) {
  const station = await request("/api/sotobo/" + id);
  let html = `<h2>${safeText(station.name)}駅</h2>`;
  html += `<p>駅番号：${safeText(station.number)}</p>`;

  html += "<section><h3>平日時刻表</h3>";
  html += makeTimetable(station.timetable.weekdays);
  html += "</section><section><h3>土休日時刻表</h3>";
  html += makeTimetable(station.timetable.holidays);
  html += "</section>";
  html += makeNavigation("#/sotobo");
  app.innerHTML = html;
}

// 時刻表の行を作る
function makeTimetable(rows) {
  if (!rows || rows.length === 0) {
    return "<p>時刻表データは未登録です。</p>";
  }

  let html = "<ul>";
  for (const row of rows) {
    html += `<li>${safeText(row.time)} ${safeText(row.destination || "")}</li>`;
  }
  html += "</ul>";
  return html;
}

// --------------------------------------------------
// 3. タスク管理システム
// --------------------------------------------------

// 未完了または完了済みのタスクを表示する
async function showTasks(completed) {
  const tasks = await request("/api/tasks");
  let html = completed ? "<h2>完了済みのタスク</h2>" : "<h2>タスク管理システム</h2>";

  html += `<p><a href="#/tasks/new">新規作成</a>　<a href="#/tasks/completed">完了済みのタスク</a></p>`;
  html += "<ul>";
  let count = 0;

  for (const task of tasks) {
    if (task.completed !== completed) {
      continue;
    }
    count++;
    html += "<li>";
    html += `優先順位 ${task.priority}：${safeText(task.title)} `;

    if (completed) {
      html += `<button onclick="restoreTask(${task.id})">未完了に戻す</button>`;
    } else {
      html += `<input type="checkbox" onchange="completeTask(${task.id}, this.checked)">完了`;
    }
    html += "</li>";
  }

  if (count === 0) {
    html += "<li>タスクはありません。</li>";
  }

  html += "</ul>" + makeNavigation("#/");
  app.innerHTML = html;
}

// 新しいタスクを入力する画面
function showNewTask() {
  app.innerHTML = `
    <h2>タスクの新規作成</h2>
    <form id="taskForm">
      <label>優先順位</label>
      <select id="priority">
        <option value="">選択してください</option>
        <option value="1">1（最優先）</option>
        <option value="2">2</option>
        <option value="3">3</option>
        <option value="4">4</option>
        <option value="5">5（優先度が低い）</option>
      </select>

      <label>タスク</label>
      <input id="taskTitle" type="text" placeholder="タスクを入力してください">

      <p>
        <a href="#/tasks">タスクの新規作成をキャンセル</a>
        <button id="addButton" type="submit" disabled>この内容を追加</button>
      </p>
    </form>`;

  const priority = document.getElementById("priority");
  const title = document.getElementById("taskTitle");
  const addButton = document.getElementById("addButton");

  // 優先順位とタスクの両方が入力されたときだけ追加できる
  function checkInput() {
    if (priority.value !== "" && title.value.trim() !== "") {
      addButton.disabled = false;
    } else {
      addButton.disabled = true;
    }
  }

  priority.addEventListener("change", checkInput);
  title.addEventListener("input", checkInput);

  // 追加ボタンが押されたときの処理
  document.getElementById("taskForm").addEventListener("submit", async function (event) {
    event.preventDefault();
    try {
      await request("/api/tasks", "POST", {
        priority: Number(priority.value),
        title: title.value.trim()
      });
      location.hash = "#/tasks/added";
    } catch (error) {
      alert(error.message);
    }
  });
}

// タスクを完了状態に変更する
async function completeTask(id, completed) {
  try {
    await request("/api/tasks/" + id, "PUT", { completed: completed });
    showTasks(false);
  } catch (error) {
    alert(error.message);
  }
}

// 完了済みタスクを未完了に戻す
async function restoreTask(id) {
  try {
    await request("/api/tasks/" + id, "PUT", { completed: false });
    showTasks(true);
  } catch (error) {
    alert(error.message);
  }
}

// HTMLのボタンから呼び出せるようにする
window.completeTask = completeTask;
window.restoreTask = restoreTask;

// タスク追加後の選択画面
function showAddedMessage() {
  app.innerHTML = `
    <h2>タスクを追加しました</h2>
    <p><a href="#/tasks/new">このまま新しいタスクを追加する</a></p>
    <p><a href="#/tasks">トップ画面にもどる</a></p>`;
}

// --------------------------------------------------
// URLに応じて、表示する画面を切り替える
// --------------------------------------------------
async function changePage() {
  const path = location.hash.slice(1) || "/";
  const parts = path.split("/").filter(Boolean);

  try {
    if (parts.length === 0) {
      showHome();
    } else if (parts[0] === "magical" && parts.length === 1) {
      await showMagicalYears();
    } else if (parts[0] === "magical" && parts.length === 2) {
      await showMagicalDetail(parts[1]);
    } else if (parts[0] === "sotobo" && parts.length === 1) {
      await showStations();
    } else if (parts[0] === "sotobo" && parts.length === 2) {
      await showStationDetail(parts[1]);
    } else if (parts[0] === "tasks" && parts.length === 1) {
      await showTasks(false);
    } else if (parts[0] === "tasks" && parts[1] === "completed") {
      await showTasks(true);
    } else if (parts[0] === "tasks" && parts[1] === "new") {
      showNewTask();
    } else if (parts[0] === "tasks" && parts[1] === "added") {
      showAddedMessage();
    } else {
      app.innerHTML = "<h2>ページが見つかりません</h2>" + makeNavigation("#/");
    }
  } catch (error) {
    showError(error);
  }
}

// URLが変わったときに画面を更新する
window.addEventListener("hashchange", changePage);

// 最初にページを開いたときにも画面を表示する
changePage();
