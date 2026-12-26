"use strict";

// app.js：サーバー側の処理をまとめたファイル
// ブラウザから届いた要求に応じて、データを返したり変更したりする。

const express = require("express");
const path = require("path");
const app = express();
const PORT = 8080;

// JSON形式のデータを受け取れるようにする
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// データはサーバー側の変数に保存する（再起動すると初期状態に戻る）。
const magicalMirai = Array.from({ length: 15 }, (_, i) => ({
  year: 2013 + i,
  themeSong: null,
  grandPrix: null,
  setlist: [],
  note: "楽曲情報・YouTube URLは確認後に登録してください。"
}));

const sotoboStations = [
  "千葉", "本千葉", "蘇我", "鎌取", "誉田", "土気", "大網",
  "永田", "本納", "新茂原", "茂原", "八積", "上総一ノ宮",
  "東浪見", "太東", "長者町", "三門", "大原", "浪花", "御宿",
  "勝浦", "鵜原", "上総興津", "行川アイランド", "安房小湊",
  "安房天津", "安房鴨川"
].map((name, i) => ({
  id: i + 1,
  number: `外${String(i + 1).padStart(2, "0")}`,
  name,
  timetable: { weekdays: [], holidays: [] }
}));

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
  res.status(201).json(item);
});
app.put("/api/magical-mirai/:year", (req, res) => {
  const item = magicalMirai.find(x => x.year === Number(req.params.year));
  if (!item) return sendNotFound(res);
  if ("themeSong" in req.body) item.themeSong = req.body.themeSong;
  if ("grandPrix" in req.body) item.grandPrix = req.body.grandPrix;
  if (Array.isArray(req.body.setlist)) item.setlist = req.body.setlist;
  res.json(item);
});
app.delete("/api/magical-mirai/:year", (req, res) => {
  const index = magicalMirai.findIndex(x => x.year === Number(req.params.year));
  if (index < 0) return sendNotFound(res);
  const removed = magicalMirai.splice(index, 1)[0];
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
  res.status(201).json(item);
});
app.put("/api/sotobo/:id", (req, res) => {
  const item = sotoboStations.find(x => x.id === Number(req.params.id));
  if (!item) return sendNotFound(res);
  if (typeof req.body.name === "string") item.name = req.body.name;
  if (typeof req.body.number === "string") item.number = req.body.number;
  if (req.body.timetable) item.timetable = req.body.timetable;
  res.json(item);
});
app.delete("/api/sotobo/:id", (req, res) => {
  const index = sotoboStations.findIndex(x => x.id === Number(req.params.id));
  if (index < 0) return sendNotFound(res);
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
