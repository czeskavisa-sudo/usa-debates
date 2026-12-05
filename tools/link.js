// Робить оркестратора доступним із будь-якого чату Claude Code на цьому компʼютері: команда /usa-debate.
//   npm run link
// Копіює агентів студії у ~/.claude/agents і ставить скіл ~/.claude/skills/usa-debate, який знає, де лежить студія.
// Після оновлення студії (git pull) запусти ще раз.
const fs = require('fs'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '..');
const home = path.join(os.homedir(), '.claude');
const agentsDst = path.join(home, 'agents'), skillDst = path.join(home, 'skills', 'usa-debate');
fs.mkdirSync(agentsDst, { recursive: true }); fs.mkdirSync(skillDst, { recursive: true });
const note = `\n\n## Де студія\nУсі шляхи в цьому файлі відносні до папки студії: \`${ROOT.replace(/\\/g, '/')}\`. Перед роботою перейди в неї ` +
  `(\`cd\`) і працюй там; команди \`npm run …\` і \`node tools/…\` запускай із цієї папки.\n`;
let n = 0;
for (const f of fs.readdirSync(path.join(ROOT, '.claude', 'agents')).filter(x => /^ud-.*\.md$/.test(x))) {
  fs.writeFileSync(path.join(agentsDst, f), fs.readFileSync(path.join(ROOT, '.claude', 'agents', f), 'utf8') + note); n++;
}
const skill = fs.readFileSync(path.join(ROOT, '.claude', 'skills', 'video', 'SKILL.md'), 'utf8')
  .replace(/^name: video$/m, 'name: usa-debate')
  .replace('# Оркестратор', `# Оркестратор\n\n**Студія лежить тут: \`${ROOT.replace(/\\/g, '/')}\`.** Цей чат може бути відкритий у будь-якій іншій папці, тому:\n` +
    `1. Спершу прочитай \`CLAUDE.md\` у папці студії — це незмінні правила.\n` +
    `2. Усі шляхи нижче відносні до папки студії. Команди запускай так: \`cd <папка студії> && npm run …\`.\n` +
    `3. У брифі кожному агентові першим рядком пиши шлях до папки студії.\n` +
    `4. Агенти називаються \`ud-…\`. Якщо в цьому чаті їх ще не видно (чат відкрито до встановлення) — запускай звичайного агента ` +
    `з вказівкою «прочитай .claude/agents/ud-<роль>.md у папці студії й дій за ним» і з моделлю, вказаною в тому файлі.\n` +
    `5. Нічого поза папкою студії не чіпай.`);
fs.writeFileSync(path.join(skillDst, 'SKILL.md'), skill);
console.log(`готово: ${n} агентів → ${agentsDst}\nкоманда /usa-debate → ${skillDst}\nстудія: ${ROOT}\nНові чати побачать команду одразу; вже відкритий чат — після перезапуску.`);
