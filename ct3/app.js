
const envInput = document.getElementById('envInput');

const testBtn = document.getElementById('testBtn');
const checkBtn = document.getElementById('checkBtn');
const generateBtn = document.getElementById('generateBtn');

const filter = document.getElementById('filter');
const resultsBody = document.getElementById('resultsBody');

const totalCount = document.getElementById('totalCount');
const validCount = document.getElementById('validCount');
const errorCount = document.getElementById('errorCount');
const syntaxCount = document.getElementById('syntaxCount');

const output = document.getElementById('output');
const copyBtn = document.getElementById('copyBtn');
const downloadBtn = document.getElementById('downloadBtn');
const message = document.getElementById('message');

let results = [];

const testData = `# Основные настройки сервера
NODE_ENV=production
PORT=3000
appName=MyService
BACKUP_PORT=70000

# Сеть и контакты
API_URL=https://api.myapp.ru
WRONG_URL=ftp://files.local
ADMIN_EMAIL=dev@company.ru
SUPPORT_EMAIL=broken-mail@site

# Секреты и ключи
JWT_SECRET=Str0ng!Pass99
DB_PASSWORD=qwerty
STRIPE_API_KEY="Sk_Live_987654321"
NODE_ENV=staging
BROKEN LINE WITHOUT EQUALS`;


testBtn.addEventListener('click', () => {
    envInput.value = testData;
    message.textContent = 'Тестовый конфиг вставлен';
});


const keyRegex = /^[A-Z][A-Z0-9_]*$/;

const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/;


const urlRegex = /^https?:\/\/(?:localhost(?::\d+)?(?:\/[^\s]*)?|(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}(?::\d+)?(?:\/[^\s]*)?)$/;


const secretRegex = /^(?=.{10,}$)(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?!.*\s).*$/;


function isValidPort(value) {
    return /^\d+$/.test(value) &&
        Number(value) >= 1 &&
        Number(value) <= 65535;
}


function validateConfig() {
    results = [];

    const lines = envInput.value.split(/\r?\n/);
    const usedKeys = new Set();

    lines.forEach((line, index) => {
        const lineNumber = index + 1;

  
        if (/^\s*$/.test(line) || /^\s*#/.test(line)) {
            return;
        }

        const match = line.match(
            /^(?<key>[^=\s]+)\s*=\s*(?<value>.*)$/
        );


        if (!match) {
            results.push({
                line: lineNumber,
                key: '-',
                value: line.trim(),
                errors: ['Синтаксическая ошибка'],
                syntax: true
            });

            return;
        }

        const key = match.groups.key.trim();

    
        const value = match.groups.value
            .trim()
            .replace(/^["']|["']$/g, '')
            .trim();

        const errors = [];

     
        if (usedKeys.has(key)) {
            errors.push('Дубликат ключа');
        } else {
            usedKeys.add(key);
        }

    
        if (!keyRegex.test(key)) {
            errors.push('Неверный формат ключа (UPPER_SNAKE_CASE)');
        }

        
        if (value === '') {
            errors.push('Значение не может быть пустым');
        }

        
        if (/PORT$/.test(key) && !isValidPort(value)) {
            errors.push('Некорректный порт (допустимо 1–65535)');
        }


        if (/URL$/.test(key) && !urlRegex.test(value)) {
            errors.push('Некорректный URL');
        }

    
        if (/EMAIL/.test(key) && !emailRegex.test(value)) {
            errors.push('Некорректный email');
        }

        if (/(SECRET|PASSWORD|TOKEN|KEY)$/.test(key) &&
            !secretRegex.test(value)) {
            errors.push('Слабый секрет: требуется 10+ символов, строчная, заглавная буква и цифра');
        }

        results.push({
            line: lineNumber,
            key,
            value,
            errors,
            syntax: false
        });
    });

    renderResults();
    renderStatistics();
}


function renderStatistics() {
    totalCount.textContent = results.length;

    const valid = results.filter(item =>
        item.errors.length === 0
    ).length;

    const errors = results.filter(item =>
        item.errors.length > 0
    ).length;

    const syntax = results.filter(item =>
        item.syntax
    ).length;

    validCount.textContent = valid;
    errorCount.textContent = errors;
    syntaxCount.textContent = syntax;
}


function renderResults() {
    resultsBody.replaceChildren();

    const filteredResults = filter.value === 'errors'
        ? results.filter(item => item.errors.length > 0)
        : results;

    filteredResults.forEach(item => {
        const tr = document.createElement('tr');

        const values = [
            item.line,
            item.key,
            item.value,
            item.errors.length === 0
                ? 'Валидно'
                : item.errors.join('; ')
        ];

        values.forEach((value, index) => {
            const td = document.createElement('td');

            td.textContent = value;

            if (index === 3) {
                td.className = item.errors.length === 0
                    ? 'valid'
                    : 'error';
            }

            tr.appendChild(td);
        });

        resultsBody.appendChild(tr);
    });
}


checkBtn.addEventListener('click', validateConfig);


filter.addEventListener('change', renderResults);


generateBtn.addEventListener('click', () => {
    let example = envInput.value;

 
    example = example.replace(
        /^(\s*[A-Za-z_][A-Za-z0-9_]*(?:SECRET|PASSWORD|TOKEN|KEY)\s*=).*$/gm,
        '$1CHANGE_ME'
    );

 
    example = example.replace(
        /^(\s*[A-Za-z_][A-Za-z0-9_]*EMAIL[A-Za-z0-9_]*\s*=).*$/gm,
        '$1admin@example.com'
    );

    output.textContent = example;
    message.textContent = '.env.example успешно сформирован';
});


copyBtn.addEventListener('click', async () => {
    const text = output.textContent;

    if (!text || text === 'Здесь появится результат генерации...') {
        message.textContent = 'Сначала сформируйте .env.example';
        return;
    }

    try {
        await navigator.clipboard.writeText(text);
        message.textContent = 'Скопировано в буфер обмена!';
    } catch (error) {
        message.textContent = 'Не удалось скопировать текст. Проверьте разрешения браузера.';
    }
});


downloadBtn.addEventListener('click', () => {
    const text = output.textContent;

    if (!text || text === 'Здесь появится результат генерации...') {
        message.textContent = 'Сначала сформируйте .env.example';
        return;
    }

    const blob = new Blob([text], {
        type: 'text/plain;charset=utf-8'
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = '.env.example';

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);

    message.textContent = 'Файл .env.example скачан';
});