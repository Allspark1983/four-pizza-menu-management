import StaffAccess from './components/StaffAccess';
import StoreOrders from './pages/StoreOrders';
// STAFF_DESK_V1
import { useEffect, useState } from 'react';
import axios from 'axios';
import { submitOrder } from './utils/api';
// CONNECTED_CHECKOUT_V1
import { Link, Route, Switch, useLocation } from 'wouter';
import Icon from './components/Icon';
import Dashboard from './pages/Dashboard';
import CustomerMenu from './pages/CustomerMenu';
import PizzaDetails from './pages/PizzaDetails';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderConfirmation from './pages/OrderConfirmation';
import { unitCents, subtotalCents, deliveryCents } from './utils/order';
import PizzaMenu from './pages/PizzaMenu';
import AddPizza from './pages/AddPizza';
import EditPizza from './pages/EditPizza';

export default function App() {
  const [location] = useLocation();
  const isCustomer = location === '/' || location === '/menu' || location.startsWith('/pizza/') || ['/cart','/checkout','/confirmation'].includes(location);
  const pageTitle = location === '/staff/orders' ? 'Incoming orders' : location === '/staff' ? 'Overview' : location === '/pizzas' ? 'Pizza menu' : location === '/add-pizza' ? 'Add pizza' : location.startsWith('/edit-pizza/') ? 'Edit pizza' : 'Workspace';
  // LO4: Lift records into the common parent; all routes share this source of truth.
  const [pizzas, setPizzas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [attempt, setAttempt] = useState(0);
  // LO4: Cart records are shared by details, cart, checkout and navigation.
  const [cart, setCart] = useState([]);
  const [order, setOrder] = useState(null);
  // FLAVOUR_PRICES_V2: canonical flavours for staff; size variants for ordering.
  const variants = pizzas.flatMap(p => [8,10,14].map(size => ({
    ...p, flavourId:p.id, id:p.id+'--'+size, size, price:p.prices[size]
  })));
  const cartItems = cart.flatMap(item => {
    const pizza = variants.find(p => p.id === item.pizzaId);
    return pizza ? [{pizza, quantity:item.quantity}] : [];
  });
  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  function addToCart(pizzaId, quantity) {
    if(!variants.some(p=>p.id===pizzaId) || !Number.isInteger(quantity) || quantity<1 || quantity>10) return;
    setCart(current => current.some(item=>item.pizzaId===pizzaId)
      ? current.map(item=>item.pizzaId===pizzaId ? {...item,quantity:Math.min(10,item.quantity+quantity)} : item)
      : [...current,{pizzaId,quantity}]);
    setNotice('Cart updated. Maximum 10 of each pizza.');
  }
  function changeQuantity(pizzaId, quantity) {
    if(!Number.isInteger(quantity)||quantity<1||quantity>10) return;
    setCart(current=>current.map(item=>item.pizzaId===pizzaId?{...item,quantity}:item));
  }
  function removeFromCart(pizzaId) { setCart(current=>current.filter(item=>item.pizzaId!==pizzaId)); }
  async function placeOrder(customer) {
    if(!cartItems.length) return false;
    const total=subtotalCents(cartItems)+deliveryCents(customer.method,cartItems);
    const saved=await submitOrder(customer,cartItems,total);
    setOrder(saved);setCart([]);setNotice('');
    return true;
  }

  // LO2: Effect + Axios consume a JSON resource, with cleanup and error handling.
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    async function loadPizzas() {
      try {
        const { data } = await axios.get('/api/pizzas', { signal: controller.signal });
        if (!Array.isArray(data)) throw new Error('Invalid menu data');
        if (!controller.signal.aborted) setPizzas(data);
      } catch (err) {
        if (!controller.signal.aborted) setError('Cannot reach the local menu API. Keep npm run server running, then retry.');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    loadPizzas();
    return () => controller.abort();
  }, [attempt]);

  // LO4: Immutable array operations; do not mutate existing state objects.
  function addPizza(details) {
    setPizzas(current => [...current, { ...details, id: crypto.randomUUID() }]);
    setNotice('Local preview only: this addition is not saved to the database yet.');
  }
  function updatePizza(id, details) {
    setPizzas(current => current.map(pizza => pizza.id === id ? { ...pizza, ...details, id } : pizza));
    setNotice('Local preview only: these edits are not saved to the database yet.');
  }
  function deletePizza(id) {
    setPizzas(current => current.filter(pizza => pizza.id !== id));
    setCart(current => current.filter(item => ![8,10,14].some(size => item.pizzaId === id+'--'+size)));
    setNotice('Local preview only: this deletion is not saved to the database yet.');
  }

  return <>
    <a className="skip-link" href="#main">Skip to content</a>
    {!isCustomer && <aside className="sidebar" aria-label="Workspace navigation">
      <Link href="/staff" className="brand"><img className="brand-logo" src="/images/fourpizza-badge.webp" alt="" /><span><span className="brand-name">four pizza<span className="brand-period">.</span></span><span className="brand-caption">MENU WORKSPACE</span></span></Link>
      <div className="nav-label">WORKSPACE</div>
      <nav aria-label="Main navigation" className="main-nav">
        {[['/staff', 'Dashboard', 'dashboard'], ['/staff/orders', 'Incoming orders', 'pizza'], ['/pizzas', 'Pizza menu', 'pizza'], ['/add-pizza', 'Add pizza', 'plus']].map(([href, label, icon]) => <Link key={href} href={href} className={`nav-link ${location === href ? 'active' : ''}`} aria-current={location === href ? 'page' : undefined}><Icon name={icon} /><span>{label}</span></Link>)}
      </nav>
      <Link href="/" className="nav-link mt-3">Customer menu →</Link>
      <div className="sidebar-note"><span className="note-symbol" aria-hidden="true">✦</span><h2>Made for sharing.</h2><p>A little care behind every slice.</p></div>
      <div className="sidebar-footer"><span className="staff-avatar" aria-hidden="true">FP</span><span><strong>Four Pizza team</strong><small>Menu administration</small></span></div>
    </aside>}
    {isCustomer && <header className="customer-header"><div className="customer-wrap customer-nav"><Link href="/" className="customer-brand"><img src="/images/fourpizza-badge.webp" alt=""/>Four Pizza<span>.</span></Link><nav aria-label="Customer navigation"><Link href="/">Menu</Link><Link href="/cart">Cart ({cartCount})</Link><Link href="/staff" className="staff-entry">Staff workspace</Link></nav></div></header>}
    <div className={isCustomer ? 'customer-workspace' : 'workspace'}>
    {!isCustomer && <header className="topbar"><span className="topbar-title">Four Pizza <span>/</span> {pageTitle}</span><span className="demo-badge">Sample menu · SGD</span></header>}
    <main id="main" className={isCustomer ? "customer-wrap customer-main" : "main-content"} tabIndex={-1}>
      {!isCustomer && location !== '/staff/orders' && <p className="alert alert-info">Menu changes are previews and reset on refresh. Orders use saved database prices.</p>}
      {(location === '/' || location === '/menu' || location === '/staff' || location === '/pizzas') && <section className="food-banner" aria-labelledby="banner-title">
        <div className="banner-copy"><p className="banner-kicker">JALAN LOKAM · SINGAPORE</p><h2 id="banner-title">Pizza for the<br/><em>whole table.</em></h2><p>A little care behind every slice.<br/>{isCustomer ? 'Pick a favourite. Bring everyone together.' : 'Your menu, freshly managed.'}</p><Link href={isCustomer ? '#customer-menu' : '/pizzas'} className="button banner-action">{isCustomer ? 'Explore the menu' : 'Manage the menu'} <span aria-hidden="true">→</span></Link></div>
        <img className="banner-image" src="/images/pizza-hero.webp" alt="Pepperoni pizza with a slice being lifted" fetchPriority="high"/>
      </section>}
      {notice && <div className="alert alert-success d-flex justify-content-between align-items-center" role="status">{notice}<button type="button" className="btn-close" aria-label="Dismiss notification" onClick={() => setNotice('')} /></div>}
      {loading ? <div className="panel p-5" role="status">Loading your menu…</div> : error ? <div className="alert alert-danger" role="alert">{error}<button className="btn btn-outline-danger ms-3" onClick={() => setAttempt(a => a + 1)}>Retry</button></div> :
        // LO5: Customer and staff client-side routes. App remains mounted across route changes.
        <StaffAccess required={!isCustomer}><Switch>
          <Route path="/"><div id="customer-menu"><CustomerMenu pizzas={variants} items={cartItems} onAdd={addToCart} onQuantity={changeQuantity} onRemove={removeFromCart}/></div></Route>
          <Route path="/menu"><div id="customer-menu"><CustomerMenu pizzas={variants} items={cartItems} onAdd={addToCart} onQuantity={changeQuantity} onRemove={removeFromCart}/></div></Route>
          <Route path="/pizza/:id">{params=><PizzaDetails key={params.id} pizza={variants.find(p=>p.id===params.id) || variants.find(p=>p.flavourId===params.id)} onAdd={addToCart}/>}</Route>
          <Route path="/cart"><Cart items={cartItems} onQuantity={changeQuantity} onRemove={removeFromCart}/></Route>
          <Route path="/checkout"><Checkout items={cartItems} onPlace={placeOrder}/></Route>
          <Route path="/confirmation"><OrderConfirmation order={order}/></Route>
          <Route path="/staff/orders"><StoreOrders/></Route>
          <Route path="/staff"><Dashboard pizzas={pizzas} /></Route>
          <Route path="/pizzas"><PizzaMenu pizzas={pizzas} onDelete={deletePizza} /></Route>
          <Route path="/add-pizza"><AddPizza onSave={addPizza} /></Route>
          <Route path="/edit-pizza/:id">{params => <EditPizza id={params.id} pizzas={pizzas} onSave={updatePizza} />}</Route>
          <Route><h1>Page not found</h1><Link href="/">Return to menu</Link></Route>
        </Switch></StaffAccess>}
    </main>
    <footer className="workspace-footer"><span>Four Pizza · Jalan Lokam</span><span>Local testing only / Orders saved to SQLite / No payment</span></footer>
    </div>
  </>;
}
