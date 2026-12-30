'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const projectRoot = path.resolve(__dirname, '..');
const context = { window: {} };
vm.createContext(context);

for (const filename of ['js/data.js', 'js/question-bank.js']) {
  const source = fs.readFileSync(path.join(projectRoot, filename), 'utf8');
  vm.runInContext(source, context, { filename });
}

context.window.PiraStorage = { getState: () => ({ examDate: '2027-04-20' }) };
context.window.PiraPlanner = {
  addDays(value, amount) {
    const date = new Date(`${value}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() + amount);
    return date.toISOString().slice(0, 10);
  }
};
const practiceSource = fs.readFileSync(path.join(projectRoot, 'js/practice.js'), 'utf8');
vm.runInContext(practiceSource, context, { filename: 'js/practice.js' });

const data = context.window.PiraData;
const pack = context.window.PiraQuestionBank.starterPack;
const subjectIds = data.subjects.map((subject) => subject.id);
const subjectCounts = Object.fromEntries(subjectIds.map((id) => [id, 0]));
const questionIds = new Set();
const prompts = new Set();

assert.equal(subjectIds.length, 7, 'Harus ada tujuh subtes.');
assert.equal(new Set(subjectIds).size, 7, 'Kode subtes harus unik.');
assert.equal(data.subjects.reduce((sum, subject) => sum + subject.officialCount, 0), 160, 'Komposisi tes harus berjumlah 160.');
assert.equal(data.examWindow.durationMinutes, 195, 'Durasi simulasi harus 195 menit.');
assert.equal(pack.date, data.startDate, 'Tanggal paket pertama harus sama dengan tanggal awal planner.');
assert.equal(pack.questions.length, 70, 'Paket awal harus berisi 70 soal.');

for (const question of pack.questions) {
  assert.ok(subjectIds.includes(question.subject), `${question.id}: kode subtes tidak dikenal.`);
  assert.ok(!questionIds.has(question.id), `${question.id}: ID soal duplikat.`);
  questionIds.add(question.id);
  subjectCounts[question.subject] += 1;
  assert.equal(question.options.length, 4, `${question.id}: harus memiliki empat opsi.`);
  assert.ok(Number.isInteger(question.answer) && question.answer >= 0 && question.answer < 4, `${question.id}: indeks jawaban tidak valid.`);
  assert.equal(question.whyWrong.length, 4, `${question.id}: alasan opsi harus mengikuti empat opsi.`);
  assert.ok(question.explanation.trim(), `${question.id}: pembahasan kosong.`);
  assert.ok(question.skill.trim(), `${question.id}: skill kosong.`);
  const promptKey = `${question.context || ''} ${question.prompt}`.toLowerCase().replace(/\s+/g, ' ').trim();
  assert.ok(!prompts.has(promptKey), `${question.id}: pertanyaan berulang.`);
  prompts.add(promptKey);
  assert.ok(!/opsi perlu diperbaiki|seharusnya|belum disesuaikan/i.test(question.explanation), `${question.id}: masih ada catatan revisi internal.`);
}

for (const id of subjectIds) {
  assert.equal(subjectCounts[id], 10, `${id}: paket harian harus memiliki sepuluh soal.`);
  const subjectQuestions = pack.questions.filter((question) => question.subject === id);
  const expectedDifficulty = {
    PU: { HOTS: 8, 'Menengah-Tinggi': 2 },
    PPU: { HOTS: 4, 'Menengah-Tinggi': 6 },
    PBM: { HOTS: 3, 'Menengah-Tinggi': 7 },
    PK: { HOTS: 4, 'Menengah-Tinggi': 6 },
    LIP: { HOTS: 7, 'Menengah-Tinggi': 3 },
    LBE: { HOTS: 7, 'Menengah-Tinggi': 3 },
    PM: { HOTS: 8, 'Menengah-Tinggi': 2 }
  }[id];
  assert.equal(subjectQuestions.filter((question) => question.level === 'HOTS').length, expectedDifficulty.HOTS, `${id}: jumlah soal HOTS tidak sesuai audit.`);
  assert.equal(subjectQuestions.filter((question) => question.level === 'Menengah-Tinggi').length, expectedDifficulty['Menengah-Tinggi'], `${id}: jumlah soal menengah-tinggi tidak sesuai audit.`);
}

for (const question of pack.questions) {
  assert.equal(new Set(question.options).size, 4, `${question.id}: opsi jawaban harus berbeda.`);
  assert.ok(question.whyWrong.every((reason) => reason.trim().length > 12), `${question.id}: alasan pengecoh harus informatif.`);
}

assert.equal(new Set(data.weeklyFocus).size, 7, 'Rotasi fokus mingguan harus mencakup tujuh subtes.');
assert.ok(data.tryouts.length >= 10, 'Kalender tryout awal perlu berisi beberapa pilihan.');
assert.ok(data.learningResources.every((resource) => resource.url.startsWith('https://')), 'Semua tautan belajar harus HTTPS.');
assert.ok(data.radio.every((item) => item.url.startsWith('https://')), 'Semua sumber Study Radio harus HTTPS.');

const starterPayload = { ...pack, type: 'daily' };
assert.equal(context.window.PiraPractice.validatePack(starterPayload).questions.length, 70, 'Paket harian valid harus diterima.');
assert.throws(() => context.window.PiraPractice.validatePack({ ...starterPayload, date: '2027-02-31' }), /tanggal kalender/, 'Tanggal yang tidak ada di kalender harus ditolak.');
assert.throws(() => context.window.PiraPractice.validatePack({ ...starterPayload, date: '2027-04-20' }), /sampai 2027-04-19/, 'Paket tidak boleh dijadwalkan pada hari ujian atau setelahnya.');
assert.throws(() => context.window.PiraPractice.validatePack({ ...starterPayload, questions: [...pack.questions, pack.questions[0]] }), /ID soal duplikat/, 'ID soal duplikat harus ditolak.');
assert.throws(() => context.window.PiraPractice.validatePack({ ...starterPayload, questions: pack.questions.map((question, index) => index === 1 ? { ...question, prompt: pack.questions[0].prompt, context: pack.questions[0].context } : question) }), /mengulang konteks dan pertanyaan/, 'Pertanyaan duplikat dalam paket harus ditolak.');

const memoryStore = new Map();
const storageContext = {
  window: { PiraData: data },
  localStorage: {
    getItem(key) { return memoryStore.has(key) ? memoryStore.get(key) : null; },
    setItem(key, value) { memoryStore.set(key, value); }
  }
};
vm.createContext(storageContext);
vm.runInContext(fs.readFileSync(path.join(projectRoot, 'js/storage.js'), 'utf8'), storageContext, { filename: 'js/storage.js' });
const storage = storageContext.window.PiraStorage;
assert.equal(storage.getState().examDate, data.defaultExamDate, 'Tanggal ujian default harus sesuai jadwal UTBK 2027.');
const backup = {
  app: 'Pira OTW Itebeh', exportVersion: 1,
  state: { ...storage.getState(), examDate: '2027-04-20', selectedDate: '2026-12-27' }
};
assert.equal(storage.importBackup(backup), true, 'Backup yang valid harus bisa dipulihkan.');
assert.throws(() => storage.importBackup({ ...backup, state: { ...backup.state, examDate: '2027-02-31' } }), /tanggalnya tidak valid/, 'Backup dengan tanggal mustahil harus ditolak.');

console.log('Pira OTW Itebeh smoke test passed.');
console.log(`Subtes: ${subjectIds.join(', ')}`);
console.log(`Paket awal: ${pack.questions.length} soal unik, 41 soal berlabel HOTS dan 29 menengah-tinggi, dengan distribusi diaudit per subtes.`);
console.log(`Komposisi tes: ${data.subjects.map((subject) => `${subject.id} ${subject.officialCount}`).join(' · ')} = 160 soal.`);
