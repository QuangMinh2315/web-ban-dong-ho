import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../contexts/CartContext';
import { orderApi } from '../services/api';
import './ShoppingCart.css';

const FALLBACK_IMAGE = '/watches-template/product-j-2.png';

const formatCurrency = (value) =>
    new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        maximumFractionDigits: 0,
    }).format(Number(value || 0));

const ShoppingCart = ({ isOpen, onClose }) => {
    const navigate = useNavigate();
    const { cartItems, removeFromCart, updateQuantity, clearCart, getTotalPrice, getTotalItems } = useCart();
    const [shippingAddress, setShippingAddress] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [createdOrder, setCreatedOrder] = useState(null);

    const handleClose = () => {
        if (!loading) {
            setError('');
            setSuccess('');
            setCreatedOrder(null);
            onClose();
        }
    };

    const goToInvoice = () => {
        const query = createdOrder?.id ? `?invoice=${createdOrder.id}` : '';
        handleClose();
        navigate(`/my-orders${query}`);
    };

    const handlePlaceOrder = async () => {
        if (!shippingAddress.trim()) {
            setError('Vui lòng nhập địa chỉ giao hàng.');
            return;
        }

        if (cartItems.length === 0) {
            setError('Giỏ hàng đang trống.');
            return;
        }

        for (const item of cartItems) {
            if (item.quantity > item.stock) {
                setError(`Sản phẩm "${item.productName}" không đủ tồn kho. Còn lại: ${item.stock}`);
                return;
            }
        }

        setLoading(true);
        setError('');
        setSuccess('');
        setCreatedOrder(null);

        try {
            const orderData = {
                items: cartItems.map((item) => ({
                    productId: item.productId,
                    quantity: item.quantity,
                })),
                shippingAddress: shippingAddress.trim(),
            };

            const response = await orderApi.create(orderData);
            const order = response.data?.order;

            setCreatedOrder(order || null);
            setSuccess(order?.id
                ? `Đặt hàng thành công. Mã hóa đơn của bạn là #${order.id}.`
                : 'Đặt hàng thành công. Đơn hàng của bạn đang được xử lý.');
            clearCart();
            setShippingAddress('');
        } catch (err) {
            setError(err.response?.data?.message || 'Lỗi khi tạo đơn hàng.');
        } finally {
            setLoading(false);
        }
    };

    const handleQuantityChange = (item, quantity) => {
        const nextQuantity = Math.min(Math.max(quantity, 0), item.stock || quantity);
        updateQuantity(item.productId, nextQuantity);
    };

    if (!isOpen) return null;

    return (
        <div className="cart-modal-overlay" onClick={handleClose}>
            <aside className="cart-modal" onClick={(event) => event.stopPropagation()} aria-label="Giỏ hàng">
                <div className="cart-modal-header">
                    <div>
                        <span>Checkout</span>
                        <h2>Giỏ hàng ({getTotalItems()} sản phẩm)</h2>
                    </div>
                    <button type="button" className="close-btn" onClick={handleClose} title="Đóng giỏ hàng">
                        <i className="fas fa-xmark" aria-hidden="true"></i>
                    </button>
                </div>

                <div className="cart-modal-content">
                    {success && (
                        <div className="cart-success-panel">
                            <i className="fas fa-circle-check" aria-hidden="true"></i>
                            <strong>{success}</strong>
                            <span>Bạn có thể xem chi tiết và in hóa đơn trong trang đơn hàng.</span>
                            <div className="cart-success-actions">
                                <button type="button" className="cart-action-btn cart-action-btn--primary" onClick={goToInvoice}>
                                    Xem hóa đơn
                                </button>
                                <button type="button" className="cart-action-btn cart-action-btn--secondary" onClick={handleClose}>
                                    Tiếp tục mua
                                </button>
                            </div>
                        </div>
                    )}

                    {!success && cartItems.length === 0 ? (
                        <div className="empty-cart">
                            <i className="fas fa-bag-shopping" aria-hidden="true"></i>
                            <p>Giỏ hàng của bạn đang trống</p>
                        </div>
                    ) : null}

                    {!success && cartItems.length > 0 && (
                        <div className="cart-items-list">
                            {cartItems.map((item) => (
                                <div key={item.productId} className="cart-item">
                                    <img src={item.imageUrl || FALLBACK_IMAGE} alt={item.productName} className="cart-item-image" />
                                    <div className="cart-item-info">
                                        <h4>{item.productName}</h4>
                                        <p className="price">{formatCurrency(item.price)}</p>
                                        <span>Còn {item.stock} sản phẩm</span>
                                    </div>
                                    <div className="cart-item-quantity" aria-label="Số lượng">
                                        <button
                                            type="button"
                                            onClick={() => handleQuantityChange(item, item.quantity - 1)}
                                            className="qty-btn"
                                            title="Giảm số lượng"
                                        >
                                            <i className="fas fa-minus" aria-hidden="true"></i>
                                        </button>
                                        <input
                                            type="number"
                                            value={item.quantity}
                                            min="0"
                                            max={item.stock}
                                            onChange={(event) => handleQuantityChange(item, parseInt(event.target.value, 10) || 0)}
                                            className="qty-input"
                                            aria-label={`Số lượng ${item.productName}`}
                                        />
                                        <button
                                            type="button"
                                            onClick={() => handleQuantityChange(item, item.quantity + 1)}
                                            className="qty-btn"
                                            title="Tăng số lượng"
                                        >
                                            <i className="fas fa-plus" aria-hidden="true"></i>
                                        </button>
                                    </div>
                                    <div className="cart-item-total">
                                        {formatCurrency(item.price * item.quantity)}
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => removeFromCart(item.productId)}
                                        className="remove-btn"
                                        title="Xóa sản phẩm"
                                    >
                                        <i className="fas fa-trash" aria-hidden="true"></i>
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {!success && cartItems.length > 0 && (
                    <div className="cart-modal-footer">
                        <label className="shipping-section">
                            <span>Địa chỉ giao hàng</span>
                            <textarea
                                value={shippingAddress}
                                onChange={(event) => setShippingAddress(event.target.value)}
                                placeholder="Nhập địa chỉ giao hàng..."
                                className="shipping-input"
                            />
                        </label>

                        {error && <div className="error-message">{error}</div>}

                        <div className="cart-summary">
                            <div className="summary-row">
                                <span>Tạm tính</span>
                                <span>{formatCurrency(getTotalPrice())}</span>
                            </div>
                            <div className="summary-row">
                                <span>Phí vận chuyển</span>
                                <span>Miễn phí</span>
                            </div>
                            <div className="summary-row total">
                                <span>Tổng cộng</span>
                                <span>{formatCurrency(getTotalPrice())}</span>
                            </div>
                        </div>

                        <div className="cart-actions">
                            <button type="button" onClick={clearCart} className="cart-action-btn cart-action-btn--secondary">
                                Xóa tất cả
                            </button>
                            <button
                                type="button"
                                onClick={handlePlaceOrder}
                                disabled={loading}
                                className="cart-action-btn cart-action-btn--primary"
                            >
                                {loading ? 'Đang xử lý...' : 'Mua hàng'}
                            </button>
                        </div>
                    </div>
                )}
            </aside>
        </div>
    );
};

export default ShoppingCart;
