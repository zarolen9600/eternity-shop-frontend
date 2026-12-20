// Empty display slots only. Category and fit tags exercise the filter UI.
const shop = {
  phone: '',
  telegram: 'Eternity_direct_manager',
  video: '',
  demoAmount: 4800,
  giftAt: 5000,
  categories: ['Усе', 'Одяг', 'Взуття', 'Розпродаж'],
  sizes: ['XS', 'S', 'M', 'L', 'XL', '37', '38', '39', '40'],
  colors: { Чорний: '#141414', Білий: '#fafafa', Сірий: '#959595', Синій: '#214a97' },
  tags: [
    [1, 'S M L XL', 0, 'new top'],
    [2, '37 38 39 40', 1, 'new'],
    [2, '37 38 39', 0, 'sale top new'],
    [1, 'XS S M L', 3, 'new sale'],
    [1, 'S M L', 2, 'top'],
    [1, 'XS M L', 1, 'sale'],
    [2, '38 39 40', 2, 'top'],
    [1, 'XS S M', 0, 'new'],
    [2, '37 39 40', 3, 'sale'],
    [1, 'M L XL', 3, 'top'],
    [1, 'XS S L', 1, 'new sale'],
    [2, '37 38 40', 0, 'top'],
  ],
}
const slots = shop.tags.map(([type, sizes, color, tags], id) => ({
  id,
  type,
  sizes: sizes.split(' '),
  color: Object.keys(shop.colors)[color],
  tags: tags.split(' '),
}))
const defaultFilter = () => ({ category: 0, size: '', color: '', group: '', query: '' })
function matches(item, f) {
  const category = shop.categories[item.type]
  const words = [
    category,
    item.color,
    ...item.sizes,
    item.tags.includes('sale') ? 'розпродаж' : '',
    item.tags.includes('top') ? 'хіти' : '',
    item.tags.includes('new') ? 'новинки' : '',
  ]
    .join(' ')
    .toLowerCase()
  return (
    (!f.category || (f.category === 3 ? item.tags.includes('sale') : item.type === f.category)) &&
    (!f.color || item.color === f.color) &&
    (!f.size || item.sizes.includes(f.size)) &&
    (!f.group || item.tags.includes(f.group)) &&
    f.query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((s) => words.includes(s))
  )
}
const storageKey = 'eternity-preview-v1'
const emptyStore = () => ({ favorites: [], cart: [], orders: [] })
function loadState() {
  try {
    return JSON.parse(localStorage.getItem(storageKey)) || emptyStore()
  } catch {
    return emptyStore()
  }
}
let state = loadState()
function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state))
  } catch {}
}
function addLine(id, size, qty = 1) {
  const line = state.cart.find((l) => l.id === id && l.size === size)
  if (line) line.qty += qty
  else state.cart.push({ id, size, qty })
  save()
}
const count = () => state.cart.reduce((sum, l) => sum + l.qty, 0)
const total = () => count() * shop.demoAmount
const money = (n) => n.toLocaleString('uk-UA') + ' ₴'
