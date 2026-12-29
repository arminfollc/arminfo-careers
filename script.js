/* Արմինֆո ՍՊԸ — shared application form for Armenian, Russian and English. */
'use strict';

const RECIPIENT = 'info@arminfo.com';
const API_ENDPOINT = '/api/apply';
const LANG = ['hy', 'ru', 'en'].includes(document.documentElement.lang) ? document.documentElement.lang : 'hy';
const COPY = {
    hy: {
        subject: 'Արմինֆո ՍՊԸ — Վաճառքի մենեջերի նոր դիմում',
        intro: 'Բարև Ձեզ։ Ցանկանում եմ դիմել Արմինֆո ՍՊԸ-ի վաճառքի մենեջերի հաստիքին։',
        name: 'Անուն, ազգանուն՝ ', phoneLabel: 'Հեռախոսահամար՝ ', city: 'Քաղաք՝ ',
        experienceLabel: 'Վաճառքի փորձ՝ ', pitch: 'Նոր հաճախորդի ներգրավման իմ մոտեցումը՝',
        required: 'Խնդրում ենք լրացնել բոլոր պարտադիր դաշտերը։',
        invalid: 'Խնդրում ենք ստուգել տվյալները։',
        invalid_fields: 'Խնդրում ենք ստուգել դաշտերի լրացումը։',
        rejected: 'Դիմումը չի ընդունվել։',
        phone: 'Խնդրում ենք նշել վավեր հեռախոսահամար։',
        experience: 'Ընտրիր աշխատանքային փորձի տարբերակը։',
        size: 'Դիմումի չափը չափազանց մեծ է։',
        format: 'Տվյալների անվավեր ձևաչափ։',
        origin: 'Դիմումը չի ընդունվել այս էջից։',
        rate: 'Դիմումների սահմանաչափը գերազանցվել է։ Խնդրում ենք փորձել ավելի ուշ։',
        method: 'Օգտագործիր դիմումի ձևը։',
        delivery: 'Փոստային համակարգը չկարողացավ ընդունել դիմումը։',
        failed: 'Չհաջողվեց ավտոմատ ուղարկել դիմումը։',
        retry: ' Փորձիր կրկին կամ օգտագործիր էլ․ փոստով ուղարկելու տարբերակը։',
        offline: 'Սա անցանց նախադիտում է։ Ավտոմատ ուղարկման համար հարկավոր է գործարկել սերվերը։ Կարող ես դիմումն ուղարկել էլ․ փոստի ծրագրով։',
        sending: 'Ուղարկվում է…',
        submit: 'Ուղարկել դիմումը',
        success: 'Շնորհակալություն։ Քո դիմումը փոխանցվել է Արմինֆո ՍՊԸ-ի փոստային համակարգին՝ info@arminfo.com հասցեով։',
        copied: 'Դիմումի տեքստը պատճենված է։',
        selected: 'Տեքստն ընտրված է։ Պատճենիր այն ձեռքով։'
    },
    ru: {
        subject: 'ООО «Арминфо» — Заявка на вакансию менеджера по продажам',
        intro: 'Здравствуйте! Хочу откликнуться на вакансию менеджера по продажам в ООО «Арминфо».',
        name: 'Имя и фамилия: ', phoneLabel: 'Номер телефона: ', city: 'Город: ',
        experienceLabel: 'Опыт продаж: ', pitch: 'Мой подход к привлечению нового клиента:',
        required: 'Пожалуйста, заполните все обязательные поля.',
        invalid: 'Пожалуйста, проверьте данные.',
        invalid_fields: 'Проверьте правильность заполнения полей.',
        rejected: 'Заявка не принята.',
        phone: 'Пожалуйста, укажите действительный номер телефона.',
        experience: 'Выберите вариант опыта работы.',
        size: 'Размер заявки слишком велик.',
        format: 'Недопустимый формат данных.',
        origin: 'Заявка с этой страницы не принята.',
        rate: 'Превышен лимит заявок. Пожалуйста, попробуйте позже.',
        method: 'Используйте форму заявки.',
        delivery: 'Почтовая система не смогла принять заявку.',
        failed: 'Не удалось автоматически отправить заявку.',
        retry: ' Попробуйте ещё раз или воспользуйтесь отправкой по электронной почте.',
        offline: 'Это локальный просмотр. Для автоматической отправки необходимо запустить сервер. Вы можете отправить заявку через почтовое приложение.',
        sending: 'Отправка…',
        submit: 'Отправить заявку',
        success: 'Спасибо! Ваша заявка передана в почтовую систему ООО «Арминфо» по адресу info@arminfo.com.',
        copied: 'Текст заявки скопирован.',
        selected: 'Текст выделен. Скопируйте его вручную.'
    },
    en: {
        subject: 'ARMINFO LLC — Sales manager application',
        intro: 'Hello! I would like to apply for the sales manager position at ARMINFO LLC.',
        name: 'Full name: ', phoneLabel: 'Phone number: ', city: 'City: ',
        experienceLabel: 'Sales experience: ', pitch: 'My approach to acquiring a new customer:',
        required: 'Please complete all required fields.',
        invalid: 'Please check your details.',
        invalid_fields: 'Please check the information entered in the fields.',
        rejected: 'The application was not accepted.',
        phone: 'Please enter a valid phone number.',
        experience: 'Please select your work experience.',
        size: 'The application is too large.',
        format: 'Invalid data format.',
        origin: 'The application could not be accepted from this page.',
        rate: 'Too many applications. Please try again later.',
        method: 'Please use the application form.',
        delivery: 'The mail system could not accept your application.',
        failed: 'Your application could not be sent automatically.',
        retry: ' Please try again or use the email option.',
        offline: 'This is a local preview. Start the server for automatic submission, or send your application using your email app.',
        sending: 'Sending…',
        submit: 'Submit application',
        success: 'Thank you! Your application has been accepted by the ARMINFO LLC mail system for delivery to info@arminfo.com.',
        copied: 'The application text has been copied.',
        selected: 'The text is selected. Copy it manually.'
    }
};
const t = COPY[LANG];
const form = document.getElementById('application-form');
const submitButton = document.getElementById('submit-button');
const message = document.getElementById('form-message');
const ready = document.getElementById('ready');
const draft = document.getElementById('draft');
const copyStatus = document.getElementById('status');
const mailLink = document.getElementById('mail-link');
const EXP_CODES = new Set(['none', 'lt1', '1to3', 'gt3']);
const FIELD_NAMES = ['name', 'phone', 'city', 'experience', 'pitch'];
const DRAFT_KEY = 'arminfo-careers-language-switch';

function displayMessage(text, isError = false) {
    message.textContent = text;
    message.classList.toggle('error', isError);
    message.classList.add('show');
    message.focus({ preventScroll: true });
    message.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

function formData() {
    const fields = new FormData(form);
    const value = key => String(fields.get(key) || '').trim();
    return {
        name: value('name'), phone: value('phone'), city: value('city'),
        experience: value('experience'), pitch: value('pitch'), website: value('website'),
        lang: LANG
    };
}

function applicationText(data) {
    const label = form.elements.experience.selectedOptions[0]?.textContent || data.experience;
    return [t.intro, '', t.name + data.name, t.phoneLabel + data.phone,
        t.city + data.city, t.experienceLabel + label, t.pitch, data.pitch].join('\n');
}

function showManualOption(data) {
    draft.value = applicationText(data);
    mailLink.href = 'mailto:' + RECIPIENT + '?subject=' + encodeURIComponent(t.subject) +
        '&body=' + encodeURIComponent(draft.value);
    ready.classList.add('show');
    copyStatus.textContent = '';
}

function fieldError(key, text) {
    displayMessage(text, true);
    const element = form.elements[key];
    if (element) {
        element.setAttribute('aria-invalid', 'true');
        element.focus();
    }
}

FIELD_NAMES.forEach(key => {
    form.elements[key].addEventListener('input', event => event.target.removeAttribute('aria-invalid'));
    form.elements[key].addEventListener('change', event => event.target.removeAttribute('aria-invalid'));
});

// Preserve an in-progress form only during a deliberate language switch.
// The temporary continuation is consumed once; never put personal data in a URL.
try {
    const stored = sessionStorage.getItem(DRAFT_KEY);
    sessionStorage.removeItem(DRAFT_KEY);
    if (stored) {
        const saved = JSON.parse(stored);
        if (saved.lang === LANG && saved.fields) {
            FIELD_NAMES.forEach(key => {
                if (typeof saved.fields[key] === 'string') form.elements[key].value = saved.fields[key];
            });
        }
    }
} catch { /* Session storage can be disabled in private/file previews. */ }

document.querySelectorAll('.language-link').forEach(link => {
    link.addEventListener('click', event => {
        if (submitButton.disabled) { event.preventDefault(); return; }
        if (link.getAttribute('aria-current') === 'page') { event.preventDefault(); return; }
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        try {
            const fields = {};
            FIELD_NAMES.forEach(key => { fields[key] = form.elements[key].value; });
            sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ lang: link.hreflang, fields }));
        } catch { /* The page still opens without restoring a draft. */ }
        if (location.hash) link.hash = location.hash;
    });
});

form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submitButton.disabled) return;
    const data = formData();
    ready.classList.remove('show');
    message.classList.remove('show');
    FIELD_NAMES.forEach(key => form.elements[key].removeAttribute('aria-invalid'));

    for (const key of FIELD_NAMES) {
        if (!data[key]) { fieldError(key, t.required); return; }
        const max = form.elements[key].maxLength;
        if (max > 0 && data[key].length > max) { fieldError(key, t.invalid_fields); return; }
    }
    const digits = data.phone.replace(/[^0-9]/g, '');
    if (!/^[+0-9() .-]+$/.test(data.phone) || digits.length < 7 || digits.length > 18) {
        fieldError('phone', t.phone); return;
    }
    if (!EXP_CODES.has(data.experience)) { fieldError('experience', t.experience); return; }
    if (location.protocol === 'file:') {
        displayMessage(t.offline, true);
        showManualOption(data);
        return;
    }

    submitButton.disabled = true;
    submitButton.textContent = t.sending;
    try {
        const response = await fetch(API_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Accept-Language': LANG },
            body: JSON.stringify(data),
            credentials: 'same-origin'
        });
        const result = await response.json().catch(() => null);
        if (!response.ok || !result || result.ok !== true) {
            const key = result && result.code;
            const localized = Object.prototype.hasOwnProperty.call(t, key) ? t[key] :
                response.status === 429 ? t.rate : response.status === 413 ? t.size : response.status === 503 ? t.delivery : t.failed;
            throw new Error(localized);
        }
        displayMessage(t.success);
        form.reset();
        ready.classList.remove('show');
    } catch (error) {
        // Only display localized and recognized message strings; network errors are generic.
        const errorMessage = error instanceof Error && Object.values(t).includes(error.message) ? error.message : t.failed;
        displayMessage(errorMessage + t.retry, true);
        showManualOption(data);
    } finally {
        submitButton.disabled = false;
        submitButton.textContent = t.submit;
    }
});

document.getElementById('copy').addEventListener('click', async () => {
    try {
        await navigator.clipboard.writeText(draft.value);
        copyStatus.textContent = t.copied;
    } catch {
        draft.focus();
        draft.select();
        copyStatus.textContent = t.selected;
    }
});
