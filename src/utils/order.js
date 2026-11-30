// Use integer cents for consistent order arithmetic.
export const money = cents => `S$${(cents / 100).toFixed(2)}`;
export const unitCents = pizza => Math.round(pizza.price * 100);
export const subtotalCents = items => items.reduce((sum, item) => sum + unitCents(item.pizza) * item.quantity, 0);
export const deliveryCents = (method, items) => method === 'delivery' && items.length ? 500 : 0;
