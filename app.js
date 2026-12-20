const $ = (s) => document.querySelector(s)
const modal = $('dialog')
const main = $('main')
const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
const titles = {
  home: 'Новинки',
  catalog: 'Каталог',
  product: 'Товар',
  bag: 'Кошик',
  checkout: 'Оформлення',
  review: 'Перевірка',
  done: 'Готово',
  orders: 'Замовлення',
  favorites: 'Обране',
  bonus: 'Мої знижки',
  shipping: 'Доставка й обмін',
  contacts: 'Контакти',
  chat: 'Підтримка',
  looks: 'Готові образи',
}
let filter = defaultFilter(),
  page = 'home',
  selected = 0,
  size = '',
  lookCount = 2,
  lookOffset = 0,
  limit = 8,
  draft = {},
  timer
const messages = []
Object.assign(icons, {
  back: 'M15 5L8 12L15 19',
  close: 'M5 5L19 19M19 5L5 19',
  minus: 'M4 12H20',
  check: 'M3 12L9 18L21 6',
  next: 'M9 5L16 12L9 19',
  gift: 'M3 11H21V21H3ZM2 7H22V11H2ZM12 7V21M12 7C2 7 6 -4 12 7C22 7 18 -4 12 7Z',
  send: 'M12 21V3M4 11L12 3L20 11',
  swap: 'M2 8H21L16 3M22 16H3L8 21',
  play: 'M6 3L21 12L6 21Z',
})
const icon = (k) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[k]}"/></svg>`
const button = (a, s, c = '') => `<button type="button" class="${c}" data-do="${a}">${s}</button>`
const btn = (a, k, label, c = 'icon') =>
  `<button type="button" class="${c}" aria-label="${label}" data-do="${a}">${icon(k)}</button>`
const links = (list) =>
  '<div class="links">' + list.map(([a, s]) => button(a, s + icon('next'))).join('') + '</div>'
const footer = [
  ['bonus', 'Бонуси та знижки'],
  ['shipping', 'Доставка й обмін'],
  ['contacts', 'Телефон і Telegram'],
  ['chat', 'Підтримка'],
]
const primary = (a, s) => button(a, s, 'cta')
const outline = (a, s) => button(a, s, 'cta outline')
const hint = (s) => `<p class="hint">${s}</p>`
const heading = (s, action = '') => `<div class="row heading"><h1>${s}</h1>${action}</div>`
const fold = (label, content) =>
  `<details><summary>${label}</summary><div class="fold">${content}</div></details>`
const empty = (k, s, t, action) =>
  `<section class="empty">${icon(k)}<h2>${s}</h2>${hint(t)}${action}</section>`
const demo = () => hint('Деморежим · Без оплати та надсилання даних')
function notify(message) {
  const t = $('#toast')
  t.textContent = message
  t.classList.add('show')
  clearTimeout(timer)
  timer = setTimeout(() => t.classList.remove('show'), 2200)
}
function panel(title, content) {
  modal.innerHTML = `<div class="row"><h2 id="modal-title">${title}</h2>${btn('close', 'close', 'Закрити')}</div>${content}`
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
modal.addEventListener('click', (e) => {
  if (e.target === modal) {
    const b = modal.getBoundingClientRect()
    if (e.clientY < b.top || e.clientY > b.bottom || e.clientX < b.left || e.clientX > b.right)
      modal.close()
  }
})
const navItems = [
  ['home', 'mark', 'Головна'],
  ['catalog', 'grid', 'Каталог'],
  ['bag', 'bag', 'Кошик'],
  ['chat', 'chat', 'Чат'],
]
function chromeUI() {
  const active =
    page === 'product' || page === 'looks'
      ? 'catalog'
      : ['checkout', 'review'].includes(page)
        ? 'bag'
        : page
  $('header').innerHTML =
    (['home', 'catalog'].includes(page) ? btn('menu', 'menu', 'Меню') : btn('back', 'back', 'Назад')) +
    button('home', '<img src="mark.png" alt="Eternity.Shop">', 'brand') +
    '<div class="tools">' +
    btn('search', 'search', 'Пошук') +
    btn('favorites', 'heart', 'Обране', 'desktop icon') +
    btn('orders', 'person', 'Кабінет', 'desktop icon') +
    '</div>'
  $('nav').innerHTML = navItems
    .map(([a, k, label]) =>
      button(
        a,
        icon(k) + label + (a === 'bag' && count() ? '<span class="badge">' + count() + '</span>' : ''),
        active === a ? 'active' : '',
      ),
    )
    .join('')
}
function favorite(id) {
  const on = state.favorites.includes(id)
  return btn(
    'fav:' + id,
    'heart',
    on ? 'Видалити з обраного' : 'В обране',
    'fav' + (on ? ' saved' : ''),
  )
}
const bars =
  '<div aria-hidden="true" class="lines"><i class="bar"></i><i class="bar size"></i><i class="bar price"></i></div>'
const media = (id, c = '') =>
  btn('product:' + id, 'mark', 'Відкрити порожню картку ' + (id + 1), 'media ' + c)
function card(id) {
  return `<article>${media(id)}${favorite(id)}${bars}${btn('pick:' + id, 'plus', 'Обрати розмір', 'add')}</article>`
}
function cards(items, editorial = false) {
  if (!items.length)
    return empty(
      'search',
      'Нічого не знайдено',
      'Спробуйте інші параметри.',
      outline('reset', 'Скинути фільтри'),
    )
  if (!editorial) return '<div class="catalog">' + items.map((x) => card(x.id)).join('') + '</div>'
  let html = ''
  for (let i = 0; i < items.length; i += 2)
    html +=
      '<div class="pair ' +
      (i % 4 ? 'reverse' : '') +
      '">' +
      items
        .slice(i, i + 2)
        .map((x) => card(x.id))
        .join('') +
      '</div>'
  return '<section class="grid">' + html + '</section>'
}
function tabs() {
  return (
    '<div class="tabs">' +
    shop.categories
      .map((s, i) => button('cat:' + i, s, filter.category === i ? 'active' : ''))
      .join('') +
    '</div>'
  )
}
function listing(home) {
  const items = slots.filter((item) => matches(item, filter))
  const extra = [
    filter.size,
    filter.color,
    filter.query,
    filter.group === 'top' ? 'Хіти' : filter.group ? 'Новинки' : '',
  ].filter(Boolean)
  return (
    heading(
      home ? 'Новинки' : 'Каталог',
      btn('filters', 'filter', 'Фільтри', 'icon ' + (extra.length ? 'lit' : '')),
    ) +
    tabs() +
    (extra.length ? button('reset', esc(extra.join(' · ')) + ' ×', 'chip active') : '') +
    cards(items.slice(0, home ? 4 : limit), home) +
    (!home && items.length > limit ? outline('more', 'Показати ще') : '')
  )
}
// Storefront and catalog
function home() {
  return (
    listing(true) +
    `<section class="week"><h2>Вибір тижня</h2><div class="banner">${media(4)}${button('product:4', 'Переглянути', 'bannerCTA')}</div></section>
 <div class="featureLinks">${links([
   ['looks', 'Готові образи'],
   ['collections', 'Категорії та хіти'],
   ['video', 'Відеоогляд'],
 ])}</div>${links(footer)}`
  )
}
function catalog() {
  return (
    listing(false) +
    links([
      ['collections', 'Добірки'],
      ['looks', 'Готові образи'],
    ])
  )
}
function filters() {
  const options = (key, values, cur) =>
    values
      .map(
        ([v, s]) =>
          `<label><input type="radio" name="${key}" value="${v}" ${String(cur) === v ? 'checked' : ''}><span>${s}</span></label>`,
      )
      .join('')
  const group = (s, key, values) =>
    '<fieldset><legend>' + s + '</legend>' + options(key, values, filter[key]) + '</fieldset>'
  panel(
    'Фільтри',
    `<form id="filters">
 ${group('Добірка', 'group', [
   ['', 'Усі'],
   ['top', 'Хіти'],
   ['new', 'Новинки'],
 ])}
 ${group(
   'Категорія',
   'category',
   shop.categories.map((s, i) => [String(i), s]),
 )}
 ${group('Розмір', 'size', [['', 'Усі'], ...shop.sizes.map((s) => [s, s])])}
 ${group('Колір', 'color', [['', 'Усі'], ...Object.entries(shop.colors).map(([s, c]) => [s, '<i class="dot" style="background:' + c + '"></i>' + s])])}
 <button class="cta">Застосувати</button>${button('reset', 'Скинути', 'textlink')}</form>`,
  )
}
function search() {
  panel(
    'Пошук',
    '<form id="search"><input name="query" autofocus placeholder="Одяг, взуття, колір або розмір" aria-label="Запит" maxlength="60" value="' +
      esc(filter.query) +
      '"><button class="cta">Знайти</button></form>' +
      links([
        ['cat:1', 'Одяг'],
        ['cat:2', 'Взуття'],
        ['cat:3', 'Розпродаж'],
      ]),
  )
}
function collections() {
  panel(
    'Категорії',
    '<div class="banners">' +
      [1, 2].map((i) => button('cat:' + i, icon('mark') + shop.categories[i])).join('') +
      '</div>' +
      links([
        ['hits', 'Хіти'],
        ['new', 'Новинки'],
        ['cat:3', 'Розпродаж'],
      ]),
  )
}
function sizeGuide() {
  const rows =
    slots[selected].type === 2
      ? [
          ['EU', 'Стопа, см'],
          ['37', '23,5'],
          ['38', '24'],
          ['39', '25'],
          ['40', '25,5'],
        ]
      : [
          ['Розмір', 'Груди', 'Талія', 'Стегна'],
          ['XS', '80–84', '60–64', '86–90'],
          ['S', '84–88', '64–68', '90–94'],
          ['M', '88–92', '68–72', '94–98'],
          ['L', '92–96', '72–76', '98–102'],
          ['XL', '96–102', '76–82', '102–108'],
        ]
  panel(
    'Таблиця розмірів',
    hint('Орієнтовні значення в сантиметрах. Перевірте заміри конкретної моделі.') +
      '<table>' +
      rows.map((row) => '<tr>' + row.map((s) => '<td>' + s + '</td>').join('') + '</tr>').join('') +
      '</table>' +
      button('close', 'Зрозуміло', 'cta'),
  )
}
function sizes() {
  return (
    '<div class="chips">' +
    slots[selected].sizes
      .map((s) => button('size:' + s, s, 'chip ' + (s === size ? 'active' : '')))
      .join('') +
    '</div>'
  )
}
function picker(quick = false) {
  panel(
    'Оберіть розмір',
    demo() +
      '<div class="choose">' +
      sizes() +
      '</div>' +
      primary(quick ? 'quick' : 'add', quick ? 'До оформлення' : 'Додати в кошик'),
  )
}
function product() {
  return `<section class="detail"><article><div class="media">${icon('mark')}</div>${favorite(selected)}</article>
 <div class="details"><h1 class="sr">Товар</h1>${bars}
 ${hint('Прев’ю картки · Товар ще не додано')}
 <div class="row"><b>Розмір</b>${button('sizes', 'Таблиця розмірів', 'textlink')}</div>
 <div class="choose">${sizes()}</div>
 <div class="gift">${icon('gift')}Подарунок від 5 000 ₴</div>
 ${primary('add', 'Купити')}${outline('quick', 'Замовити швидко')}
 ${links([footer[1]])}
 ${fold('Опис і заміри', 'Колір —<br>Зріст моделі —<br>Розмір на моделі —')}
 ${fold('Відгуки (0)', 'Відгуків поки немає.' + button('feedback', 'Залишити відгук', 'textlink'))}</div></section>`
}
function looks() {
  const ids = [lookOffset ? 7 : 0, 1, 3].slice(0, lookCount)
  return (
    heading('Готові образи') +
    '<div class="tabs">' +
    [2, 3].map((n) => button('look:' + n, n + ' в 1', n === lookCount ? 'active' : '')).join('') +
    '</div><div class="outfit">' +
    ids.map((i) => media(i)).join('') +
    '</div>' +
    outline('swap', icon('swap') + 'Змінити верх') +
    primary('set', 'Обрати розміри комплекту')
  )
}
function outfit() {
  const ids = [lookOffset ? 7 : 0, 1, 3].slice(0, lookCount)
  panel(
    'Розміри комплекту',
    demo() +
      '<form id="set">' +
      ids
        .map(
          (id, j) =>
            '<fieldset><legend>' +
            ['Верх', 'Взуття', 'Низ'][j] +
            '</legend>' +
            slots[id].sizes
              .map(
                (s) =>
                  '<label><input type="radio" required name="' +
                  id +
                  '" value="' +
                  s +
                  '"><span>' +
                  s +
                  '</span></label>',
              )
              .join('') +
            '</fieldset>',
        )
        .join('') +
      '<button class="cta">Додати комплект</button></form>',
  )
}
// Cart, checkout and local order summary
function cartLines(edit = true, rows = state.cart) {
  return rows
    .map(
      (line, i) => `<div class="cartLine">${media(line.id)}
 <div><b>Демо-позиція</b>${edit ? button('resize:' + i, 'Розмір ' + line.size + ' · Змінити', 'textlink') : hint('Розмір ' + line.size)}${hint(money(shop.demoAmount))}
 ${edit ? `<div class="counter">${btn('less:' + i, 'minus', 'Зменшити кількість')}${line.qty}${btn('plus:' + i, 'plus', 'Збільшити кількість')}</div>` : hint('Кількість ' + line.qty)}</div>
 ${edit ? btn('delete:' + i, 'close', 'Видалити') : ''}</div>`,
    )
    .join('')
}
function summary() {
  const left = shop.giftAt - total()
  return `<div class="summary"><div class="gift">${icon('gift')}${left > 0 ? 'До подарунка ще ' + money(left) : 'Подарунок додано'}</div>
 <progress value="${Math.min(total(), shop.giftAt)}" max="${shop.giftAt}" aria-label="Прогрес до подарунка"></progress>
 <div class="row"><b>Разом</b><b>${money(total())}</b></div>${demo()}</div>`
}
function bag() {
  return (
    heading('Кошик') +
    (count()
      ? '<div class="columns"><div>' +
        cartLines() +
        '</div><div>' +
        summary() +
        primary('checkout', 'Оформити замовлення') +
        outline('catalog', 'Продовжити вибір') +
        '</div></div>'
      : empty(
          'bag',
          'Кошик порожній',
          'Виберіть розмір у порожній картці або перевірте оформлення з тестовою сумою.',
          primary('catalog', 'До каталогу') + outline('trial', 'Перевірити з 4 800 ₴'),
        ))
  )
}
function field(name, label, placeholder, attr = '') {
  return `<label class="field">${label}<input name="${name}" value="${esc(draft[name])}" placeholder="${placeholder}" required maxlength="80" ${attr}></label>`
}
const methods = ['У відділення', 'У поштомат', 'Кур’єром']
const payments = ['При отриманні', 'Онлайн']
function choices(key, title, list) {
  return (
    '<fieldset><legend>' +
    title +
    '</legend>' +
    list
      .map(
        (s, i) =>
          `<label><input type="radio" name="${key}" value="${s}" ${draft[key] === s || (!draft[key] && !i) ? 'checked' : ''}><span>${s}</span></label>`,
      )
      .join('') +
    '</fieldset>'
  )
}
function address(method) {
  return method === methods[2]
    ? field('address', 'Адреса', 'Вулиця, будинок, квартира')
    : field(
        'point',
        method === methods[1] ? 'Номер поштомата' : 'Номер відділення',
        '№',
        'inputmode="numeric" pattern="[0-9]{1,8}"',
      )
}
function checkout() {
  return (
    heading('Оформлення') +
    hint('Використовуйте тестові дані. Жодних платежів чи відправлень.') +
    `<form id="checkout" class="columns" autocomplete="off"><div>
 ${button('autofill', 'Заповнити тестовими даними', 'textlink')}
 ${field('name', 'Ім’я та прізвище', 'Введіть ім’я та прізвище', 'minlength="3"')}
 ${field('phone', 'Телефон', '+380…', 'type="tel" pattern="[+]?(380|0)[0-9]{9}" title="Введіть 0 і 9 цифр або +380 і 9 цифр"')}
 ${choices('method', 'Нова пошта', methods)}${field('city', 'Місто', 'Назва міста')}
 <div id="address">${address(draft.method)}</div>${choices('pay', 'Оплата', payments)}</div>
 <div>${summary()}<button class="cta">Перевірити замовлення</button>${button('bag', 'Змінити кошик', 'textlink')}</div></form>`
  )
}
function review() {
  return (
    heading('Перевірка') +
    `<div class="columns"><div>${cartLines(false)}${button('bag', 'Редагувати кошик', 'textlink')}</div>
 <div><h2>Отримувач</h2>${hint([draft.name, draft.phone, draft.city, draft.method, draft.method === methods[2] ? draft.address : draft.point, draft.pay].map(esc).join('<br>'))}
 ${button('checkout', 'Змінити дані', 'textlink')}${summary()}${primary('confirm', 'Підтвердити демозамовлення')}</div></div>`
  )
}
function done() {
  return empty(
    'check',
    'Демо завершено',
    'Запис збережений лише в цьому браузері. Оплати та відправлення не буде.',
    primary('orders', 'Мої замовлення') + outline('home', 'На головну'),
  )
}
// Account, information pages and support
function account() {
  return (
    '<div class="tabs account">' +
    [
      ['orders', 'Замовлення'],
      ['bonus', 'Знижки'],
      ['favorites', 'Обране'],
    ]
      .map(([a, s]) => button(a, s, page === a ? 'active' : ''))
      .join('') +
    '</div>'
  )
}
function orders() {
  return (
    heading('Кабінет') +
    account() +
    (state.orders.length
      ? state.orders
          .map((o) =>
            fold(
              'Демо №' + o.id + ' · ' + money(o.amount),
              esc(o.date) +
                ' · Тест завершено<br>' +
                esc(o.method) +
                ' · ' +
                esc(o.pay) +
                cartLines(false, o.lines),
            ),
          )
          .join('')
      : empty(
          'bag',
          'Замовлень поки немає',
          'Тут з’явиться історія тестових замовлень.',
          outline('bag', 'Відкрити кошик'),
        )) +
    links([['clear', 'Скинути демодані']])
  )
}
function favorites() {
  return (
    heading('Кабінет') +
    account() +
    (state.favorites.length
      ? cards(state.favorites.map((i) => slots[i]))
      : empty(
          'heart',
          'Обране порожнє',
          'Торкніться серця на картці, щоб зберегти її тут.',
          outline('catalog', 'До каталогу'),
        ))
  )
}
function bonus() {
  return (
    heading('Кабінет') +
    account() +
    `<div class="benefits">${[
      ['−10%', 'На перше замовлення'],
      ['−5%', 'За підписку в соцмережах'],
      ['100 ₴', 'За відгук із фото'],
      ['Подарунок', 'За замовлення від 5 000 ₴'],
    ]
      .map(([n, s]) => '<div><b>' + n + '</b>' + hint(s) + '</div>')
      .join('')}</div>` +
    hint('Максимальна знижка — 20%. У деморежимі знижки не застосовуються.') +
    links([
      ['contacts', 'Контакти'],
      ['catalog', 'Перейти до каталогу'],
    ])
  )
}
function shipping() {
  return (
    heading('Доставка й обмін') +
    fold(
      'Доставка',
      'У демоверсії доступний вибір відділення, поштомата або кур’єра Нової пошти. Вартість і строки уточнюйте в менеджера.',
    ) +
    fold(
      'Як обміняти товар',
      'Перед відправленням напишіть менеджеру номер замовлення та бажаний розмір. Узгодьте адресу повернення.',
    ) +
    fold('Оплата', 'Способи оплати показані для перевірки оформлення. Кошти не списуються.') +
    links([footer[2], footer[3]])
  )
}
function contacts() {
  return (
    heading('Контакти') +
    `<div class="contact"><h2>Telegram</h2><a href="https://t.me/${shop.telegram}" target="_blank" rel="noopener">@${shop.telegram}</a>
 <h2>Телефон</h2>${shop.phone ? '<a href="tel:' + shop.phone + '">' + shop.phone + '</a>' : hint('Номер ще не вказано.')}</div>` +
    links([footer[3], footer[1]])
  )
}
const questions = ['Як обрати розмір?', 'Як обміняти товар?', 'Які є бонуси?']
const answers = [
  'Відкрийте таблицю розмірів на сторінці товару й порівняйте свої заміри.',
  'Підготуйте номер замовлення і напишіть менеджеру для узгодження обміну.',
  'Перше замовлення дає 10%, підписка — 5%, фотовідгук — 100 ₴. Від 5 000 ₴ передбачений подарунок.',
]
function conversation() {
  return messages
    .map(
      ({ q, a }) =>
        '<div class="bubble mine">' +
        esc(q) +
        '</div><div class="bubble">' +
        esc(a) +
        (a === fallback ? outline('manager', 'Звернутися до менеджера') : '') +
        '</div>',
    )
    .join('')
}
const fallback = 'Тут знадобиться менеджер. Можна скопіювати запитання та відкрити Telegram.'
function chat() {
  return (
    heading('Підтримка') +
    hint('Демочат · Локальні відповіді без ШІ. Повідомлення нікуди не надсилаються.') +
    '<div class="conversation"><div class="bubble">Вітаємо в Eternity! Чим допомогти?</div><div class="chips">' +
    questions.map((q, i) => button('ask:' + i, q, 'chip')).join('') +
    '</div><div id="messages">' +
    conversation() +
    '</div></div>' +
    '<form id="chat"><input name="message" maxlength="500" required placeholder="Ваше запитання" aria-label="Ваше запитання"><button aria-label="Надіслати">' +
    icon('send') +
    '</button></form>' +
    button('manager', 'Зв’язатися з менеджером', 'textlink')
  )
}
function ask(q) {
  if (!q.trim()) return
  const n = [/розмір|заміри/i, /обмін|поверн/i, /знижк|бонус|подарун/i].findIndex((r) => r.test(q))
  messages.push({ q, a: answers[n] || fallback })
  $('#messages').innerHTML = conversation()
  $('#chat').reset()
  $('#chat').scrollIntoView({ block: 'center' })
}
function manager() {
  panel(
    'Менеджер',
    hint('Скопіюйте запитання й надішліть його в Telegram самостійно.') +
      (messages.length
        ? '<textarea readonly aria-label="Запитання">' +
          esc(messages.at(-1).q) +
          '</textarea>' +
          outline('copy', 'Скопіювати запитання')
        : '') +
      '<a class="cta" href="https://t.me/' +
      shop.telegram +
      '" target="_blank" rel="noopener">Відкрити Telegram</a>',
  )
}
// History routing and delegated UI events
const pages = {
  home,
  catalog,
  product,
  bag,
  checkout,
  review,
  done,
  orders,
  favorites,
  bonus,
  shipping,
  contacts,
  chat,
  looks,
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
function draw(animate = false) {
  main.className = ['home', 'catalog', 'product', 'favorites'].includes(page)
    ? 'wide'
    : ['bag', 'checkout', 'review'].includes(page)
      ? 'split'
      : ''
  chromeUI()
  document.title = titles[page] + ' — Eternity.Shop'
  main.innerHTML = pages[page]()
  if (animate && !reduced.matches) {
    main.animate(
      [
        { opacity: 0, transform: 'translateY(10px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 300, easing: 'cubic-bezier(.22,1,.36,1)' },
    )
  }
}
function route() {
  const [key, id] = location.hash.slice(1).split(':')
  page = Object.hasOwn(pages, key) ? key : 'home'
  if (['checkout', 'review'].includes(page) && !count()) page = 'bag'
  if (page === 'review' && !draft.name) page = 'checkout'
  if (page === 'product') {
    selected = slots[Number(id)]?.id ?? 0
    size = ''
  }
  draw(true)
  window.scrollTo(0, history.state?.scroll || 0)
  main.focus({ preventScroll: true })
}
function go(key) {
  modal.close()
  history.replaceState({ ...history.state, scroll: scrollY }, '')
  history.pushState({ inside: true }, '', '#' + key)
  route()
}
function applyFilters() {
  limit = 8
  modal.close()
  if (!['home', 'catalog'].includes(page)) go('catalog')
  else draw(true)
}
function showMenu() {
  panel(
    'Eternity.Shop',
    links([
      ['home', 'Головна'],
      ['catalog', 'Каталог'],
      ['looks', 'Готові образи'],
      ['orders', 'Мої замовлення'],
      ['favorites', 'Обране'],
      ...footer,
    ]),
  )
}
function add(quick = false) {
  if (!size) return picker(quick)
  addLine(selected, size)
  modal.close()
  chromeUI()
  if (quick) return go('checkout')
  panel(
    'Додано до кошика',
    hint('Розмір ' + size + ' · Демонстраційна сума ' + money(shop.demoAmount)) +
      primary('bag', 'Переглянути кошик') +
      outline('close', 'Продовжити вибір'),
  )
}
function feedback() {
  panel(
    'Відгук',
    hint('Локальне прев’ю без публікації.') +
      '<form id="feedback"><label class="field">Ваші враження<textarea required maxlength="600"></textarea></label><label class="field">Фото<input type="file" accept="image/*"></label><button class="cta">Переглянути відгук</button></form>',
  )
}
function handle(a, n) {
  const id = Number(n)
  if (a === 'close') return modal.close()
  if (a === 'back') return history.state?.inside ? history.back() : go('home')
  if (a === 'product') return go('product:' + id)
  if (a === 'catalog' || a === 'home') {
    filter = defaultFilter()
    limit = 8
  }
  if (Object.hasOwn(pages, a)) return go(a)
  if (a === 'cat') {
    const fromCollection = modal.open
    filter = { ...defaultFilter(), category: id }
    if (fromCollection) {
      limit = 8
      return go('catalog')
    }
    return applyFilters()
  }
  if (a === 'reset') {
    filter = defaultFilter()
    return applyFilters()
  }
  if (a === 'hits' || a === 'new') {
    filter = { ...defaultFilter(), group: a === 'hits' ? 'top' : 'new' }
    limit = 8
    return go('catalog')
  }
  if (a === 'more') {
    limit += 8
    return draw()
  }
  if (a === 'fav') {
    const saved = state.favorites.includes(id)
    state.favorites = saved ? state.favorites.filter((i) => i !== id) : [...state.favorites, id]
    save()
    notify(saved ? 'Видалено з обраного' : 'Збережено в обраному')
    if (page === 'favorites') return draw()
    document
      .querySelectorAll('[data-do="fav:' + id + '"]')
      .forEach((el) => (el.outerHTML = favorite(id)))
    return
  }
  if (a === 'pick') {
    selected = id
    size = ''
    return picker()
  }
  if (a === 'size') {
    size = n
    document.querySelectorAll('.choose').forEach((el) => (el.innerHTML = sizes()))
    return
  }
  if (a === 'add' || a === 'quick') {
    return add(a === 'quick')
  }
  if (a === 'look') {
    lookCount = id
    return draw(true)
  }
  if (a === 'swap') {
    lookOffset = 1 - lookOffset
    return draw(true)
  }
  if (a === 'resize') {
    const line = state.cart[id]
    panel(
      'Змінити розмір',
      '<div class="chips">' +
        slots[line.id].sizes
          .map((s) =>
            button('updateSize:' + id + ',' + s, s, 'chip ' + (s === line.size ? 'active' : '')),
          )
          .join('') +
        '</div>',
    )
    return
  }
  if (a === 'updateSize') {
    const [index, next] = n.split(',')
    const [line] = state.cart.splice(Number(index), 1)
    addLine(line.id, next, line.qty)
    modal.close()
    draw()
    notify('Розмір оновлено')
    return
  }
  if (a === 'trial') {
    addLine(0, 'M')
    return draw(true)
  }
  if (['plus', 'less', 'delete'].includes(a)) {
    const line = state.cart[id]
    line.qty += a === 'plus' ? 1 : -1
    if (a === 'delete' || line.qty < 1) state.cart.splice(id, 1)
    save()
    return draw()
  }
  if (a === 'autofill') {
    draft = {
      name: 'Тестове замовлення',
      phone: '+380000000000',
      city: 'Київ',
      point: '1',
      address: 'Тестова, 1',
      method: $('#checkout [name=method]:checked').value,
      pay: $('#checkout [name=pay]:checked').value,
    }
    return draw()
  }
  if (a === 'confirm' && count()) {
    state.orders.unshift({
      id: state.orders.length + 1,
      lines: state.cart,
      amount: total(),
      method: draft.method,
      pay: draft.pay,
      date: new Date().toLocaleDateString('uk-UA'),
    })
    state.cart = []
    draft = {}
    save()
    return go('done')
  }
  if (a === 'ask') return ask(questions[id])
  if (a === 'copy') {
    $('textarea').select()
    return navigator.clipboard
      ?.writeText(messages.at(-1).q)
      .then(() => {
        modal.close()
        notify('Скопійовано')
      })
      .catch(() => {})
  }
  if (a === 'clear')
    return panel(
      'Скинути демодані?',
      hint('Кошик, обране та тестові замовлення буде очищено в цьому браузері.') +
        primary('erase', 'Очистити') +
        outline('close', 'Скасувати'),
    )
  if (a === 'erase') {
    state = emptyStore()
    draft = {}
    messages.length = 0
    save()
    return go('home')
  }
  if (a === 'video')
    return panel(
      'Відеоогляд',
      shop.video
        ? '<video controls playsinline src="' + esc(shop.video) + '"></video>'
        : '<div class="media preview">' + icon('play') + '</div>' + hint('Відео товару ще не додано.'),
    )
  const actions = {
    menu: showMenu,
    search,
    filters,
    sizes: sizeGuide,
    collections,
    set: outfit,
    manager,
    feedback,
  }
  actions[a]?.()
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-do]')
  if (el) handle(...el.dataset.do.split(':'))
})
document.addEventListener('input', (e) => {
  if (e.target.form?.id === 'checkout') {
    draft[e.target.name] = e.target.value
    if (e.target.name === 'method') $('#address').innerHTML = address(e.target.value)
  }
})
document.addEventListener('submit', (e) => {
  e.preventDefault()
  const f = e.target,
    data = Object.fromEntries(new FormData(f))
  switch (f.id) {
    case 'filters':
      filter = { ...defaultFilter(), ...data, category: Number(data.category) }
      applyFilters()
      break
    case 'search':
      filter = { ...defaultFilter(), query: data.query }
      limit = 8
      go('catalog')
      break
    case 'set':
      Object.entries(data).forEach(([i, s]) => addLine(+i, s))
      go('bag')
      break
    case 'checkout':
      draft = data
      go('review')
      break
    case 'chat':
      ask(data.message)
      break
    case 'feedback': {
      const file = f.querySelector('input').files[0]
      panel(
        'Прев’ю відгуку',
        hint(esc(f.querySelector('textarea').value)) +
          '<div id="photo"></div>' +
          primary('close', 'Готово'),
      )
      if (file && file.type.startsWith('image/')) {
        const img = new Image()
        img.src = URL.createObjectURL(file)
        img.onload = () => URL.revokeObjectURL(img.src)
        $('#photo').append(img)
      }
      break
    }
  }
})
history.scrollRestoration = 'manual'
window.addEventListener('popstate', () => {
  modal.close()
  route()
})
route()
