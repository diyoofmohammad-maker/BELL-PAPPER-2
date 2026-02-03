import { useState } from 'react';
import './App.css';
import jsPDF from 'jspdf';
import { supabase } from './supabaseClient';


// --- Data ---
const CATEGORIES = [
  { id: 'islamic', name: 'Islamic Counter', icon: '🌙', desc: 'Essentials for the counter service' },
  { id: 'table', name: 'Table', icon: '🍽️', desc: 'Table settings and arrangements' },
  { id: 'buffet', name: 'Buffet', icon: '🍲', desc: 'Buffet line equipment and layout' },
];

const SUB_CATEGORIES = {
  islamic: [
    { id: 'ic-1', name: 'Frill', price: 0 },
    { id: 'ic-2', name: 'Single Top', price: 0 },
    { id: 'ic-3', name: 'Double Top', price: 0 },
    { id: 'ic-4', name: 'Chair Cover', price: 0 },
    { id: 'ic-5', name: 'Bow', price: 0 },
    { id: 'ic-6', name: 'Islamich Over Top', price: 0 },
    { id: 'ic-7', name: 'Veg Iver Top', price: 0 },
    { id: 'ic-8', name: 'Centre Red Top', price: 0 },
    { id: 'ic-9', name: 'Set Over Top', price: 0 },
  ],
  table: [
    { id: 'tb-1', name: 'Frill', price: 0 },
    { id: 'tb-2', name: 'Single Top', price: 0 },
    { id: 'tb-3', name: 'Chair', price: 0 },
    { id: 'tb-4', name: 'Bow', price: 0 },
    { id: 'tb-5', name: 'Set OverTop', price: 0 },
  ],
  buffet: [
    { id: 'bf-1', name: 'Frill', price: 0 },
    { id: 'bf-2', name: 'Single Top', price: 0 },
    { id: 'bf-3', name: 'Double Top', price: 0 },
    { id: 'bf-4', name: 'Chair', price: 0 },
    { id: 'bf-5', name: 'Bow', price: 0 },
    { id: 'bf-6', name: 'Over Top', price: 0 },
  ],
};

function App() {
  const [activeCategory, setActiveCategory] = useState(null);
  const [cart, setCart] = useState({}); // { itemId: quantity }
  const [categoryMultipliers, setCategoryMultipliers] = useState({}); // { categoryId: multiplier }
  const [showPreview, setShowPreview] = useState(false);

  // Helper function - must be defined before use
  const getSubCategory = (id) => {
    for (const key in SUB_CATEGORIES) {
      const found = SUB_CATEGORIES[key].find(item => item.id === id);
      if (found) return { ...found, categoryId: key };
    }
    return null;
  };

  // derived state
  const cartItemIds = Object.keys(cart);
  const totalItems = cartItemIds.reduce((sum, id) => {
    const item = getSubCategory(id);
    const multiplier = categoryMultipliers[item?.categoryId] || 1;
    return sum + (cart[id] * multiplier);
  }, 0);

  const updateQuantity = (itemId, delta) => {
    setCart(prev => {
      const current = prev[itemId] || 0;
      const next = Math.max(0, current + delta);
      // Always update the cart, even if 0 (to keep items visible)
      return { ...prev, [itemId]: next };
    });
  };

  const addItemToCart = (itemId) => {
    setCart(prev => ({
      ...prev,
      [itemId]: (prev[itemId] || 0) + 1
    }));
  };

  const handleCategorySelect = (categoryId) => {
    setActiveCategory(categoryId);

    // Auto-add all items from this category to cart with quantity 1
    setCart(prev => {
      const nextCart = { ...prev };
      SUB_CATEGORIES[categoryId]?.forEach(item => {
        // Only add if not already in cart
        if (nextCart[item.id] === undefined) {
          nextCart[item.id] = 1;
        }
      });
      return nextCart;
    });

    // Initialize multiplier to 1 if not set
    setCategoryMultipliers(prev => ({
      ...prev,
      [categoryId]: prev[categoryId] || 1
    }));
  };

  const handleCategoryMultiplierChange = (categoryId, value) => {
    const next = parseInt(value, 10);
    if (!isNaN(next) && next >= 1) {
      setCategoryMultipliers(prev => ({ ...prev, [categoryId]: next }));
    } else if (value === '') {
      setCategoryMultipliers(prev => ({ ...prev, [categoryId]: 1 }));
    }
  };

  const handleManualQuantity = (itemId, value) => {
    // Allow empty string for typing, but don't update state to NaN usually
    // or handle it by letting it be empty string in UI but treating as 0?
    // Current state is { id: number }.
    // Let's just parse. If invalid/empty, set to 0.
    const next = parseInt(value, 10);
    if (!isNaN(next) && next >= 0) {
      setCart(prev => ({ ...prev, [itemId]: next }));
    } else if (value === '') {
      // if user clears input, temporarily set to 0 so it doesn't break
      setCart(prev => ({ ...prev, [itemId]: 0 }));
    }
  };

  const removeFromCart = (itemId) => {
    setCart(prev => {
      const { [itemId]: _, ...rest } = prev;
      return rest;
    });
  };

  const generatePDFAndShare = () => {
    const doc = new jsPDF();
    const phoneNumber = '917994427388'; // WhatsApp format: country code + number

    // PDF Header
    doc.setFontSize(20);
    doc.text('Bell Paper 2 Order', 105, 20, { align: 'center' });

    doc.setFontSize(10);
    doc.text(`Date: ${new Date().toLocaleDateString()}`, 105, 28, { align: 'center' });
    doc.text(`Time: ${new Date().toLocaleTimeString()}`, 105, 33, { align: 'center' });

    let yPos = 45;

    // Group items by category
    const groupedItems = cartItemIds.reduce((acc, id) => {
      const item = getSubCategory(id);
      if (!acc[item.categoryId]) acc[item.categoryId] = [];
      acc[item.categoryId].push(id);
      return acc;
    }, {});

    // Build WhatsApp message
    let whatsappMessage = '*Bell Paper 2 Order*\n\n';

    Object.entries(groupedItems).forEach(([categoryId, itemIds]) => {
      const category = CATEGORIES.find(c => c.id === categoryId);
      const multiplier = categoryMultipliers[categoryId] || 1;

      // Category header in PDF
      doc.setFontSize(14);
      doc.setFont(undefined, 'bold');
      doc.text(`${category?.icon} ${category?.name} (${multiplier} ${multiplier === 1 ? 'Set' : 'Sets'})`, 20, yPos);
      yPos += 8;

      // WhatsApp category header
      whatsappMessage += `*${category?.name}* (${multiplier} ${multiplier === 1 ? 'Set' : 'Sets'})\n`;

      // Table header
      doc.setFontSize(10);
      doc.setFont(undefined, 'bold');
      doc.text('Item', 25, yPos);
      doc.text('Per Set', 120, yPos);
      if (multiplier > 1) doc.text('× Sets', 145, yPos);
      doc.text('Total', 175, yPos);
      yPos += 6;

      // Items
      doc.setFont(undefined, 'normal');
      itemIds.forEach(id => {
        const item = getSubCategory(id);
        const qty = cart[id];
        const total = qty * multiplier;

        if (yPos > 270) {
          doc.addPage();
          yPos = 20;
        }

        doc.text(item?.name || '', 25, yPos);
        doc.text(qty.toString(), 120, yPos);
        if (multiplier > 1) doc.text(`× ${multiplier}`, 145, yPos);
        doc.text(total.toString(), 175, yPos);

        // Add to WhatsApp message
        whatsappMessage += `  • ${item?.name}: ${qty}`;
        if (multiplier > 1) whatsappMessage += ` × ${multiplier} = ${total}`;
        whatsappMessage += '\n';

        yPos += 6;
      });

      yPos += 5;
      whatsappMessage += '\n';
    });

    // Grand Total
    yPos += 5;
    doc.setFontSize(14);
    doc.setFont(undefined, 'bold');
    doc.text(`Grand Total: ${totalItems} Items`, 105, yPos, { align: 'center' });

    whatsappMessage += `*Grand Total: ${totalItems} Items*`;

    // Save PDF
    const pdfFileName = `BellPaper2_Order_${Date.now()}.pdf`;
    doc.save(pdfFileName);

    // Open WhatsApp with message
    const encodedMessage = encodeURIComponent(whatsappMessage);
    const whatsappUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

    // Open WhatsApp in new tab
    window.open(whatsappUrl, '_blank');

    // Close preview modal
    setShowPreview(false);
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmitOrder = async () => {
    setIsSubmitting(true);
    try {
      // Prepare order summary
      const orderSummary = {
        total_items: totalItems,
        items: cartItemIds.map(id => {
          const item = getSubCategory(id);
          const multiplier = categoryMultipliers[item.categoryId] || 1;
          return {
            name: item.name,
            quantity_per_set: cart[id],
            sets: multiplier,
            total_quantity: cart[id] * multiplier,
            category: item.categoryId
          };
        }),
        timestamp: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('orders')
        .insert([orderSummary]);

      if (error) throw error;

      alert('Order successfully saved to Supabase!');
      setCart({}); // Clear cart after success
      setShowPreview(false);
    } catch (error) {
      console.error('Error saving order:', error);
      alert('Failed to save order to Supabase. Check if your "orders" table exists and is accessible.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="app-container">
      <header className="glass">
        <div className="container flex justify-between items-center" style={{ padding: '1rem 2rem' }}>
          <div className="logo">
            <h1>Bell Paper 2</h1>
          </div>
          <div className="cart-summary badge" style={{ fontSize: '1rem', padding: '0.5rem 1rem' }}>
            🛒 {totalItems} Items
          </div>
        </div>
      </header>

      <main className="container main-content">
        <div className="content-grid">
          {/* Left Panel: Navigation & Selection */}
          <section className="selection-panel">
            {!activeCategory ? (
              <div className="category-grid animate-fade-in">
                <h2 style={{ gridColumn: '1/-1' }}>Select Service Type</h2>
                {CATEGORIES.map(cat => (
                  <div
                    key={cat.id}
                    className="card category-card"
                    onClick={() => handleCategorySelect(cat.id)}
                  >
                    <div className="cat-icon">{cat.icon}</div>
                    <h3>{cat.name}</h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{cat.desc}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="items-view animate-fade-in">
                <div className="category-header">
                  <div className="flex items-center gap-4 mb-4">
                    <button className="btn" onClick={() => setActiveCategory(null)}>← Back</button>
                    <h2>{CATEGORIES.find(c => c.id === activeCategory)?.name}</h2>
                  </div>
                </div>

                <div className="grid grid-cols-2">
                  {SUB_CATEGORIES[activeCategory]?.map(item => {
                    const qty = cart[item.id] || 0;
                    return (
                      <div key={item.id} className={`card item-card ${qty > 0 ? 'active' : ''}`}>
                        <div className="flex justify-between items-center mb-2">
                          <span className="item-name">{item.name}</span>
                          {qty > 0 && <span className="badge">{qty}</span>}
                        </div>
                        <div className="qty-controls flex items-center justify-end gap-2">
                          <button
                            className="btn icon-btn"
                            onClick={(e) => { e.stopPropagation(); updateQuantity(item.id, -1); }}
                            disabled={qty === 0}
                          >
                            −
                          </button>
                          <span style={{ width: '20px', textAlign: 'center' }}>{qty}</span>
                          <button
                            className="btn icon-btn btn-primary"
                            onClick={(e) => { e.stopPropagation(); addItemToCart(item.id); }}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>

          {/* Right Panel: Cart */}
          <section className="cart-panel glass">
            <h2>Your Order</h2>

            {cartItemIds.length === 0 ? (
              <div className="empty-cart">
                <p style={{ color: 'var(--text-secondary)' }}>No items yet.</p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                  Select a category and add items to get started.
                </p>
              </div>
            ) : (
              <div className="cart-list">
                {/* Group items by category */}
                {Object.entries(
                  cartItemIds.reduce((acc, id) => {
                    const item = getSubCategory(id);
                    if (!acc[item.categoryId]) acc[item.categoryId] = [];
                    acc[item.categoryId].push(id);
                    return acc;
                  }, {})
                ).map(([categoryId, itemIds]) => {
                  const category = CATEGORIES.find(c => c.id === categoryId);
                  const multiplier = categoryMultipliers[categoryId] || 1;

                  return (
                    <div key={categoryId} className="category-section">
                      <div className="category-section-header">
                        <div style={{ fontWeight: '700', fontSize: '0.9rem', marginBottom: '0.5rem' }}>
                          {category?.icon} {category?.name}
                        </div>

                        <div className="multiplier-control-compact">
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginRight: '0.5rem' }}>
                            Sets:
                          </span>
                          <button
                            className="btn-small"
                            onClick={() => handleCategoryMultiplierChange(categoryId, multiplier - 1)}
                          >
                            −
                          </button>
                          <input
                            type="number"
                            min="1"
                            className="qty-input"
                            style={{ width: '45px' }}
                            value={multiplier}
                            onChange={(e) => handleCategoryMultiplierChange(categoryId, e.target.value)}
                          />
                          <button
                            className="btn-small"
                            onClick={() => handleCategoryMultiplierChange(categoryId, multiplier + 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>

                      {itemIds.map(id => {
                        const item = getSubCategory(id);
                        const qty = cart[id];
                        const total = qty * multiplier;
                        return (
                          <div key={id} className="cart-item">
                            <div className="flex justify-between items-center">
                              <div style={{ flex: 1 }}>
                                <div className="font-bold">{item?.name}</div>
                                {multiplier > 1 && (
                                  <div style={{ fontSize: '0.75rem', color: 'var(--accent)', marginTop: '0.25rem' }}>
                                    {qty} × {multiplier} sets = <strong>{total}</strong>
                                  </div>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <button className="btn-small" onClick={() => updateQuantity(id, -1)}>−</button>
                                <input
                                  type="number"
                                  min="0"
                                  className="qty-input"
                                  value={qty}
                                  onChange={(e) => handleManualQuantity(id, e.target.value)}
                                />
                                <button className="btn-small" onClick={() => updateQuantity(id, 1)}>+</button>
                                <button
                                  className="btn-danger-text"
                                  onClick={() => removeFromCart(id)}
                                  style={{ marginLeft: '0.5rem', color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer' }}
                                >
                                  ×
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="cart-footer">
              <div className="flex justify-between items-center mb-4" style={{ borderTop: '1px solid var(--border)', paddingTop: '1rem' }}>
                <span>Total Items</span>
                <span className="font-bold">{totalItems}</span>
              </div>
              <button
                className="btn btn-primary"
                style={{ width: '100%' }}
                onClick={() => setShowPreview(true)}
                disabled={cartItemIds.length === 0}
              >
                Finish & Preview Order
              </button>
            </div>
          </section>
        </div>
      </main>

      {/* Preview Modal */}
      {showPreview && (
        <div className="modal-overlay" onClick={() => setShowPreview(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>Order Preview</h2>
              <button
                className="btn-close"
                onClick={() => setShowPreview(false)}
                style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--text-secondary)' }}
              >
                ×
              </button>
            </div>

            <div className="modal-body">
              {Object.entries(
                cartItemIds.reduce((acc, id) => {
                  const item = getSubCategory(id);
                  if (!acc[item.categoryId]) acc[item.categoryId] = [];
                  acc[item.categoryId].push(id);
                  return acc;
                }, {})
              ).map(([categoryId, itemIds]) => {
                const category = CATEGORIES.find(c => c.id === categoryId);
                const multiplier = categoryMultipliers[categoryId] || 1;

                return (
                  <div key={categoryId} className="preview-category">
                    <div className="preview-category-header">
                      <h3>{category?.icon} {category?.name}</h3>
                      <span className="badge" style={{ fontSize: '0.9rem' }}>{multiplier} {multiplier === 1 ? 'Set' : 'Sets'}</span>
                    </div>

                    <table className="preview-table">
                      <thead>
                        <tr>
                          <th style={{ textAlign: 'left' }}>Item</th>
                          <th style={{ textAlign: 'center' }}>Per Set</th>
                          {multiplier > 1 && <th style={{ textAlign: 'center' }}>× Sets</th>}
                          <th style={{ textAlign: 'right' }}>Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {itemIds.map(id => {
                          const item = getSubCategory(id);
                          const qty = cart[id];
                          const total = qty * multiplier;

                          return (
                            <tr key={id}>
                              <td>{item?.name}</td>
                              <td style={{ textAlign: 'center' }}>{qty}</td>
                              {multiplier > 1 && <td style={{ textAlign: 'center' }}>× {multiplier}</td>}
                              <td style={{ textAlign: 'right', fontWeight: '600' }}>{total}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                );
              })}

              <div className="preview-total">
                <div className="flex justify-between items-center">
                  <span style={{ fontSize: '1.2rem', fontWeight: '700' }}>Grand Total</span>
                  <span style={{ fontSize: '1.5rem', fontWeight: '700', color: 'var(--accent)' }}>{totalItems} Items</span>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn" onClick={() => setShowPreview(false)} disabled={isSubmitting}>
                ← Back to Edit
              </button>
              <button
                className="btn btn-primary"
                onClick={handleSubmitOrder}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Saving...' : 'Confirm & Submit to Supabase'}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .app-container {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
        }

        .main-content {
          flex: 1;
          display: flex;
          padding-top: 2rem;
        }

        .content-grid {
          display: grid;
          grid-template-columns: 1fr 350px;
          gap: 2rem;
          width: 100%;
          align-items: start;
        }

        @media (max-width: 768px) {
          .content-grid {
            grid-template-columns: 1fr;
          }
          .cart-panel {
            position: fixed; /* Simplified for now, in real app maybe sticky or modal */
            bottom: 0;
            left: 0;
            right: 0;
            top: auto;
            border-radius: 20px 20px 0 0;
            z-index: 100;
            max-height: 50vh;
            overflow-y: auto;
            display: none; /* Hide by default on mobile for MVP unless toggled */
          }
        }

        .category-card {
          cursor: pointer;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 1rem;
          height: 100%;
        }

        .cat-icon {
          font-size: 3rem;
        }

        .category-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
          gap: 1.5rem;
        }

        .item-card {
          border-left: 3px solid transparent;
        }

        .item-card.active {
          border-left-color: var(--accent);
          background: rgba(229, 9, 20, 0.1); /* Subtle red tint */
        }

        .icon-btn {
          width: 30px;
          height: 30px;
          padding: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
        }

        .cart-panel {
          position: sticky;
          top: 2rem;
          max-height: calc(100vh - 4rem);
          overflow-y: auto;
          display: flex;
          flex-direction: column;
        }

        .cart-list {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 1rem;
          margin: 1rem 0;
          overflow-y: auto;
        }


        .cart-item {
          background: rgba(255,255,255,0.03);
          padding: 0.75rem;
          border-radius: 8px;
        }

        .category-section {
          margin-bottom: 1.5rem;
        }

        .category-section-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 0.75rem;
          background: rgba(229, 9, 20, 0.15);
          border-radius: 8px;
          margin-bottom: 0.5rem;
          border-left: 3px solid var(--accent);
        }

        .multiplier-control-compact {
          display: flex;
          align-items: center;
          gap: 0.5rem;
        }


        .btn-small {
          width: 24px;
          height: 24px;
          padding: 0;
          background: var(--bg-color);
          border: 1px solid var(--border);
          color: var(--text-primary);
          border-radius: 4px;
          cursor: pointer;
        }

        .btn-small:hover { border-color: var(--text-primary); }

        .qty-input {
          width: 40px;
          background: transparent;
          border: 1px solid var(--border);
          color: var(--text-primary);
          border-radius: 4px;
          text-align: center;
          padding: 2px;
          font-family: inherit;
        }
        .qty-input:focus {
          outline: none;
          border-color: var(--accent);
        }
        /* Remove arrows from number input */
        .qty-input::-webkit-outer-spin-button,
        .qty-input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        .qty-input {
          -moz-appearance: textfield;
        }

        .multiplier-input {
          width: 60px;
          background: transparent;
          border: 1px solid var(--border);
          color: var(--text-primary);
          border-radius: 4px;
          text-align: center;
          padding: 4px;
          font-family: inherit;
          font-size: 1.1rem;
          font-weight: 600;
        }
        .multiplier-input:focus {
          outline: none;
          border-color: var(--accent);
        }
        .multiplier-input::-webkit-outer-spin-button,
        .multiplier-input::-webkit-inner-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        .multiplier-input {
          -moz-appearance: textfield;
        }

        /* Modal Styles */
        .modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: rgba(0, 0, 0, 0.8);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(4px);
        }

        .modal-content {
          background: var(--card-bg);
          border: 1px solid var(--border);
          border-radius: 12px;
          max-width: 800px;
          width: 90%;
          max-height: 90vh;
          display: flex;
          flex-direction: column;
          box-shadow: var(--shadow-lg);
        }

        .modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 1.5rem;
          border-bottom: 1px solid var(--border);
        }

        .modal-header h2 {
          margin: 0;
        }

        .modal-body {
          flex: 1;
          overflow-y: auto;
          padding: 1.5rem;
        }

        .preview-category {
          margin-bottom: 2rem;
        }

        .preview-category-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 1rem;
          padding-bottom: 0.5rem;
          border-bottom: 2px solid var(--accent);
        }

        .preview-category-header h3 {
          margin: 0;
        }

        .preview-table {
          width: 100%;
          border-collapse: collapse;
        }

        .preview-table th {
          padding: 0.75rem;
          background: rgba(229, 9, 20, 0.15);
          font-weight: 600;
          font-size: 0.85rem;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .preview-table td {
          padding: 0.75rem;
          border-bottom: 1px solid var(--border);
        }

        .preview-table tbody tr:last-child td {
          border-bottom: none;
        }

        .preview-total {
          margin-top: 2rem;
          padding: 1.5rem;
          background: rgba(229, 9, 20, 0.15);
          border-radius: 8px;
          border: 2px solid var(--accent);
        }

        .modal-footer {
          display: flex;
          justify-content: space-between;
          gap: 1rem;
          padding: 1.5rem;
          border-top: 1px solid var(--border);
        }

        .modal-footer .btn {
          flex: 1;
        }
      `}</style>
    </div>
  );
}

export default App;
