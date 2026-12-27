"use strict";

// app.js：サーバー側の処理をまとめたファイル
// ブラウザから届いた要求に応じて、データを返したり変更したりする。

const express = require("express");
const path = require("path");
const fs = require("fs");
const app = express();
const PORT = 8080;

// JSON形式のデータを受け取れるようにする
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// JSONファイルの場所を指定する
const magicalFile = path.join(
  __dirname,
  "data",
  "magical.json"
);

const sotoboFile = path.join(
  __dirname,
  "data",
  "sotobo.json"
);

// JSONファイルを読み込む関数
function loadJson(filePath) {

  // ファイルの内容を文字列として取得する
  const jsonText = fs.readFileSync(filePath, "utf8");

  // JSON形式をJavaScriptのデータに変換する
  return JSON.parse(jsonText);
}

// JSONファイルに保存する関数
function saveJson(filePath, data) {

  // JavaScriptのデータをJSON形式に変換する
  const jsonText = JSON.stringify(data, null, 2);

  // JSONファイルに書き込む
  fs.writeFileSync(filePath, jsonText, "utf8");
}

// JSONファイルからデータを取得する
let magicalMirai = loadJson(magicalFile);
let sotoboStations = loadJson(sotoboFile);


let tasks = [];
let nextTaskId = 1;

function sendNotFound(res) {
  return res.status(404).json({ error: "指定されたデータが見つかりません。" });
}

// 1. マジカルミライのデータを扱うAPI
app.get("/api/magical-mirai", (req, res) => res.json(magicalMirai));
app.get("/api/magical-mirai/:year", (req, res) => {
  const item = magicalMirai.find(x => x.year === Number(req.params.year));
  return item ? res.json(item) : sendNotFound(res);
});
app.post("/api/magical-mirai", (req, res) => {
  const year = Number(req.body.year);
  if (!Number.isInteger(year) || year < 2013 || year > 2027 ||
      magicalMirai.some(x => x.year === year)) {
    return res.status(400).json({ error: "年を正しく指定してください（2013～2027、重複不可）。" });
  }
  const item = {
    year,
    themeSong: req.body.themeSong || null,
    grandPrix: req.body.grandPrix || null,
    setlist: Array.isArray(req.body.setlist) ? req.body.setlist : [],
    note: ""
  };
  magicalMirai.push(item);
  magicalMirai.sort((a, b) => a.year - b.year);

  // JSONファイルに保存する
  saveJson(magicalFile, magicalMirai);

  res.status(201).json(item);
});

app.put("/api/magical-mirai/:year", (req, res) => {
  const item = magicalMirai.find(x => x.year === Number(req.params.year));
  if (!item) return sendNotFound(res);
  if ("themeSong" in req.body) item.themeSong = req.body.themeSong;
  if ("grandPrix" in req.body) item.grandPrix = req.body.grandPrix;
  if (Array.isArray(req.body.setlist)) item.setlist = req.body.setlist;

  // JSONファイルに保存する
  saveJson(magicalFile, magicalMirai);

  res.json(item);
});

app.delete("/api/magical-mirai/:year", (req, res) => {
  const index = magicalMirai.findIndex(x => x.year === Number(req.params.year));
  if (index < 0) return sendNotFound(res);
  const removed = magicalMirai.splice(index, 1)[0];

  // JSONファイルに保存する
  saveJson(magicalFile, magicalMirai);

  res.json(removed);
});

// 2. 外房線の駅データを扱うAPI
app.get("/api/sotobo", (req, res) => res.json(sotoboStations));
app.get("/api/sotobo/:id", (req, res) => {
  const item = sotoboStations.find(x => x.id === Number(req.params.id));
  return item ? res.json(item) : sendNotFound(res);
});
app.post("/api/sotobo", (req, res) => {
  if (!req.body.name || !req.body.number) {
    return res.status(400).json({ error: "駅名と駅番号を入力してください。" });
  }
  const id = Math.max(0, ...sotoboStations.map(x => x.id)) + 1;
  const item = {
    id, name: String(req.body.name), number: String(req.body.number),
    timetable: req.body.timetable || { weekdays: [], holidays: [] }
  };
  sotoboStations.push(item);

  // JSONファイルに保存する
  saveJson(sotoboFile, sotoboStations)

  res.status(201).json(item);
});
app.put("/api/sotobo/:id", (req, res) => {
  const item = sotoboStations.find(x => x.id === Number(req.params.id));
  if (!item) return sendNotFound(res);
  if (typeof req.body.name === "string") item.name = req.body.name;
  if (typeof req.body.number === "string") item.number = req.body.number;
  if (req.body.timetable) item.timetable = req.body.timetable;

  // JSONファイルに保存する
  saveJson(sotoboFile, sotoboStations)

  res.json(item);
});

app.delete("/api/sotobo/:id", (req, res) => {
  const index = sotoboStations.findIndex(x => x.id === Number(req.params.id));
  if (index < 0) return sendNotFound(res);
  
  // JSONファイルに保存する
  saveJson(sotoboFile, sotoboStations)
  
  res.json(sotoboStations.splice(index, 1)[0]);

  
});

// 3. タスクのデータを扱うAPI
app.get("/api/tasks", (req, res) => {
  const ordered = [...tasks].sort((a, b) =>
    a.priority - b.priority || a.id - b.id
  );
  res.json(ordered);
});
app.get("/api/tasks/:id", (req, res) => {
  const item = tasks.find(x => x.id === Number(req.params.id));
  return item ? res.json(item) : sendNotFound(res);
});
app.post("/api/tasks", (req, res) => {
  const priority = Number(req.body.priority);
  const title = String(req.body.title || "").trim();
  if (!Number.isInteger(priority) || priority < 1 || priority > 5 || !title) {
    return res.status(400).json({ error: "優先順位（1～5）とタスクを入力してください。" });
  }
  const item = { id: nextTaskId++, priority, title, completed: false };
  tasks.push(item);
  res.status(201).json(item);
});
app.put("/api/tasks/:id", (req, res) => {
  const item = tasks.find(x => x.id === Number(req.params.id));
  if (!item) return sendNotFound(res);
  if ("priority" in req.body) {
    const p = Number(req.body.priority);
    if (!Number.isInteger(p) || p < 1 || p > 5) {
      return res.status(400).json({ error: "優先順位は1～5で指定してください。" });
    }
    item.priority = p;
  }
  if (typeof req.body.title === "string" && req.body.title.trim()) item.title = req.body.title.trim();
  if (typeof req.body.completed === "boolean") item.completed = req.body.completed;
  res.json(item);
});
app.delete("/api/tasks/:id", (req, res) => {
  const index = tasks.findIndex(x => x.id === Number(req.params.id));
  if (index < 0) return sendNotFound(res);
  res.json(tasks.splice(index, 1)[0]);
});

app.get("*", (req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

// サーバーを起動する
app.listen(PORT, () => {
  console.log(`Webサーバを起動しました: http://localhost:${PORT}`);
});
