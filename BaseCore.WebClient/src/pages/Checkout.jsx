import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import { orderApi } from '../services/api';
import StorefrontHeader from '../components/StorefrontHeader';
import './Checkout.css';

const ASSET_BASE = '/watches-template';

const PAYMENT_METHODS = [
    { value: 'cod', label: 'Thanh toán khi nhận hàng', icon: 'fa-money-bill-wave' },
    { value: 'bank', label: 'Chuyển khoản ngân hàng', icon: 'fa-building-columns' },
    { value: 'store', label: 'Thanh toán tại cửa hàng', icon: 'fa-store' },
];

const formatCurrency = (value) =>
    new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        maximumFractionDigits: 0,
    }).format(Number(value || 0));

const normalizeSpaces = (value) => String(value || '').trim().replace(/\s+/g, ' ');

const Checkout = () => {
    const navigate = useNavigate();
    const { user, logout } = useAuth();
    const {
        cartItems,
        removeFromCart,
        updateQuantity,
        clearCart,
        getTotalPrice,
        getTotalItems,
    } = useCart();

    const [buyer, setBuyer] = useState({
        fullName: '',
        phone: '',
        email: '',
        city: '',
        district: '',
        ward: '',
        addressLine: '',
        note: '',
        paymentMethod: 'cod',
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [createdOrder, setCreatedOrder] = useState(null);

    const subtotal = getTotalPrice();
    const totalItems = getTotalItems();
    const paymentLabel = useMemo(
        () => PAYMENT_METHODS.find((item) => item.value === buyer.paymentMethod)?.label || PAYMENT_METHODS[0].label,
        [buyer.paymentMethod]
    );

    useEffect(() => {
    if (!user) return;

    setBuyer((current) => ({
        ...current,
        fullName: current.fullName || '',
        email: '',
        phone: '',
    }));
}, [user]);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleFieldChange = (field, value) => {
        setBuyer((current) => ({ ...current, [field]: value }));
        setError('');
    };

    const handleQuantityChange = (item, quantity) => {
        const parsedQuantity = Number(quantity || 0);
        const requestedQuantity = Number.isFinite(parsedQuantity) ? parsedQuantity : 0;
        const maxQuantity = Number(item.stock || requestedQuantity || 0);
        const nextQuantity = Math.min(Math.max(requestedQuantity, 0), maxQuantity);
        updateQuantity(item.productId, nextQuantity);
    };

    const buildShippingAddress = () => {
        const name = normalizeSpaces(buyer.fullName);
        const phone = normalizeSpaces(buyer.phone);
        const email = normalizeSpaces(buyer.email);
        const city = normalizeSpaces(buyer.city);
        const district = normalizeSpaces(buyer.district);
        const ward = normalizeSpaces(buyer.ward);
        const addressLine = normalizeSpaces(buyer.addressLine);
        const note = normalizeSpaces(buyer.note);

        return [
            `Tên: ${name}`,
            `SĐT: ${phone}${email ? ` | Email: ${email}` : ''}`,
            `Địa chỉ: ${addressLine}, ${ward}, ${district}, ${city}`,
            `Thanh toán: ${paymentLabel}${note ? ` | Ghi chú: ${note}` : ''}`,
        ].join('\n');
    };

    const validateOrder = () => {
        if (cartItems.length === 0) return 'Giỏ hàng đang trống.';
        if (!normalizeSpaces(buyer.fullName)) return 'Vui lòng nhập họ tên người nhận.';
        if (!/^[0-9+\s.-]{9,20}$/.test(normalizeSpaces(buyer.phone))) return 'Vui lòng nhập số điện thoại hợp lệ.';
        if (buyer.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(buyer.email.trim())) return 'Email chưa đúng định dạng.';
        if (!normalizeSpaces(buyer.city)) return 'Vui lòng nhập tỉnh/thành phố.';
       // if (!normalizeSpaces(buyer.district)) return 'Vui lòng nhập quận/huyện.';
        if (!normalizeSpaces(buyer.ward)) return 'Vui lòng nhập phường/xã.';
        if (!normalizeSpaces(buyer.addressLine)) return 'Vui lòng nhập địa chỉ cụ thể.';

        for (const item of cartItems) {
            if (Number(item.quantity || 0) > Number(item.stock || 0)) {
                return `Sản phẩm "${item.productName}" không đủ tồn kho. Còn lại: ${item.stock}`;
            }
        }

        if (buildShippingAddress().length > 500) {
            return 'Thông tin giao hàng quá dài. Vui lòng rút gọn địa chỉ hoặc ghi chú.';
        }

        return '';
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        const validationError = validateOrder();
        if (validationError) {
            setError(validationError);
            return;
        }

        setLoading(true);
        setError('');

        try {
            const response = await orderApi.create({
                items: cartItems.map((item) => ({
                    productId: item.productId,
                    quantity: item.quantity,
                })),
                shippingAddress: buildShippingAddress(),
            });

            setCreatedOrder(response.data?.order || null);
            clearCart();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (err) {
            setError(err.response?.data?.message || 'Không thể tạo đơn hàng. Vui lòng thử lại.');
        } finally {
            setLoading(false);
        }
    };

    if (createdOrder) {
        return (
            <div className="checkout-page">
                <StorefrontHeader activeNav="checkout" />

                <main className="checkout-success">
                    <i className="fas fa-circle-check" aria-hidden="true"></i>
                    <h1>Đặt hàng thành công</h1>
                    <p>Hóa đơn #{createdOrder.id} đã được tạo và đang chờ xử lý.</p>
                    <div className="checkout-success__actions">
                        <Link to={`/my-orders?invoice=${createdOrder.id}`} className="checkout-btn checkout-btn--primary">
                            <i className="fas fa-receipt" aria-hidden="true"></i>
                            <span>Xem hóa đơn</span>
                        </Link>
                        <Link to="/shop" className="checkout-btn checkout-btn--secondary">
                            <i className="fas fa-store" aria-hidden="true"></i>
                            <span>Tiếp tục mua</span>
                        </Link>
                    </div>
                </main>
            </div>
        );
    }

    return (
        <div className="checkout-page">
            <StorefrontHeader activeNav="checkout" />

            <header className="checkout-header">
                <Link to="/shop" className="checkout-brand">
                    <img src={`${ASSET_BASE}/logo.png`} alt="Watches Shop" />
                    <span>Watches Shop</span>
                </Link>

                <nav className="checkout-header__nav" aria-label="Điều hướng checkout">
                    <Link to="/shop">
                        <i className="fas fa-store" aria-hidden="true"></i>
                        <span>Cửa hàng</span>
                    </Link>
                    <Link to="/my-orders">
                        <i className="fas fa-receipt" aria-hidden="true"></i>
                        <span>Hóa đơn</span>
                    </Link>
                    <button type="button" onClick={handleLogout}>
                        <i className="fas fa-right-from-bracket" aria-hidden="true"></i>
                        <span>Đăng xuất</span>
                    </button>
                </nav>
            </header>

            <main className="checkout-shell">
                <div className="checkout-title">
                    <div>
                        <span>Checkout</span>
                        <h1>Thanh toán đơn hàng</h1>
                    </div>
                    <div className="checkout-counter">
                        <strong>{totalItems}</strong>
                        <span>sản phẩm</span>
                    </div>
                </div>

                {cartItems.length === 0 ? (
                    <section className="checkout-empty">
                        <i className="fas fa-bag-shopping" aria-hidden="true"></i>
                        <h2>Giỏ hàng đang trống</h2>
                        <Link to="/shop" className="checkout-btn checkout-btn--primary">
                            <i className="fas fa-store" aria-hidden="true"></i>
                            <span>Chọn sản phẩm</span>
                        </Link>
                    </section>
                ) : (
                    <form className="checkout-grid" onSubmit={handleSubmit}>
                        <section className="checkout-panel">
                            <div className="checkout-panel__heading">
                                <i className="fas fa-user-check" aria-hidden="true"></i>
                                <h2>Thông tin người mua</h2>
                            </div>

                            <div className="checkout-form">
                                <label>
                                    <span>Họ và tên</span>
                                    <input
                                        type="text"
                                        value={buyer.fullName}
                                        maxLength="50"
                                        onChange={(event) => handleFieldChange('fullName', event.target.value)}
                                        placeholder="Nguyễn Văn A"
                                    />
                                </label>
                                <label>
                                    <span>Số điện thoại</span>
                                    <input
                                        type="tel"
                                        value={buyer.phone}
                                        maxLength="20"
                                        onChange={(event) => handleFieldChange('phone', event.target.value)}
                                        placeholder="0901234567"
                                    />
                                </label>
                                <label>
                                    <span>Email</span>
                                    <input
                                        type="email"
                                        value={buyer.email}
                                        maxLength="56"
                                        onChange={(event) => handleFieldChange('email', event.target.value)}
                                        placeholder="email@example.com"
                                    />
                                </label>
                                <label>
                                    <span>Tỉnh/Thành phố</span>
                                    <input
                                        type="text"
                                        value={buyer.city}
                                        maxLength="32"
                                        onChange={(event) => handleFieldChange('city', event.target.value)}
                                        placeholder="Hà Nội"
                                    />
                                </label>
                               
                                <label>
                                    <span>Phường/Xã</span>
                                    <input
                                        type="text"
                                        value={buyer.ward}
                                        maxLength="32"
                                        onChange={(event) => handleFieldChange('ward', event.target.value)}
                                        placeholder="Phương Tú"
                                    />
                                </label>
                                <label className="checkout-form__wide">
                                    <span>Địa chỉ cụ thể</span>
                                    <input
                                        type="text"
                                        value={buyer.addressLine}
                                        maxLength="30"
                                        onChange={(event) => handleFieldChange('addressLine', event.target.value)}
                                        placeholder="Số nhà, tên đường, tòa nhà"
                                    />
                                </label>
                                <label className="checkout-form__wide">
                                    <span>Ghi chú</span>
                                    <textarea
                                        value={buyer.note}
                                        maxLength="80"
                                        onChange={(event) => handleFieldChange('note', event.target.value)}
                                        placeholder="Thời gian nhận hàng, lưu ý khi giao"
                                    />
                                </label>
                            </div>

                            <div className="checkout-payment">
                                <h3>Phương thức thanh toán</h3>
                                <div className="checkout-payment__options">
                                    {PAYMENT_METHODS.map((method) => (
                                        <label key={method.value} className={buyer.paymentMethod === method.value ? 'active' : ''}>
                                            <input
                                                type="radio"
                                                name="paymentMethod"
                                                value={method.value}
                                                checked={buyer.paymentMethod === method.value}
                                                onChange={(event) => handleFieldChange('paymentMethod', event.target.value)}
                                            />
                                            <i className={`fas ${method.icon}`} aria-hidden="true"></i>
                                            <span>{method.label}</span>
                                        </label>
                                    ))}
                                </div>
                            </div>
                        </section>

                        <aside className="checkout-summary">
                            <div className="checkout-panel__heading">
                                <i className="fas fa-cart-shopping" aria-hidden="true"></i>
                                <h2>Giỏ hàng</h2>
                            </div>

                            <div className="checkout-items">
                                {cartItems.map((item) => (
                                    <article key={item.productId} className="checkout-item">
                                        <img src={item.imageUrl} alt={item.productName} />
                                        <div className="checkout-item__info">
                                            <h3>{item.productName}</h3>
                                            <span>{formatCurrency(item.price)}</span>
                                            <small>Còn {item.stock} sản phẩm</small>
                                            <div className="checkout-quantity">
                                                <button
                                                    type="button"
                                                    onClick={() => handleQuantityChange(item, item.quantity - 1)}
                                                    title="Giảm số lượng"
                                                >
                                                    <i className="fas fa-minus" aria-hidden="true"></i>
                                                </button>
                                                <input
                                                    type="number"
                                                    min="0"
                                                    max={item.stock}
                                                    value={item.quantity}
                                                    onChange={(event) => handleQuantityChange(item, event.target.value)}
                                                    aria-label={`Số lượng ${item.productName}`}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => handleQuantityChange(item, item.quantity + 1)}
                                                    title="Tăng số lượng"
                                                >
                                                    <i className="fas fa-plus" aria-hidden="true"></i>
                                                </button>
                                            </div>
                                        </div>
                                        <div className="checkout-item__side">
                                            <button
                                                type="button"
                                                onClick={() => removeFromCart(item.productId)}
                                                title="Xóa sản phẩm"
                                            >
                                                <i className="fas fa-trash" aria-hidden="true"></i>
                                            </button>
                                            <strong>{formatCurrency(item.price * item.quantity)}</strong>
                                        </div>
                                    </article>
                                ))}
                            </div>

                            {error && <div className="checkout-error">{error}</div>}

                            <div className="checkout-total">
                                <div>
                                    <span>Tạm tính</span>
                                    <strong>{formatCurrency(subtotal)}</strong>
                                </div>
                                <div>
                                    <span>Phí vận chuyển</span>
                                    <strong>Miễn phí</strong>
                                </div>
                                <div className="checkout-total__final">
                                    <span>Tổng cộng</span>
                                    <strong>{formatCurrency(subtotal)}</strong>
                                </div>
                            </div>

                            <div className="checkout-actions">
                                <button
                                    type="button"
                                    className="checkout-btn checkout-btn--secondary"
                                    onClick={clearCart}
                                    disabled={loading}
                                >
                                    <i className="fas fa-trash-can" aria-hidden="true"></i>
                                    <span>Xóa tất cả</span>
                                </button>
                                <button
                                    type="submit"
                                    className="checkout-btn checkout-btn--primary"
                                    disabled={loading}
                                >
                                    <i className={loading ? 'fas fa-spinner fa-spin' : 'fas fa-check'} aria-hidden="true"></i>
                                    <span>{loading ? 'Đang xử lý' : 'Mua hàng'}</span>
                                </button>
                            </div>
                        </aside>
                    </form>
                )}
            </main>
        </div>
    );
};

export default Checkout;
