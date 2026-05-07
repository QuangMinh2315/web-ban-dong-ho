import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { productApi } from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import StorefrontHeader from '../components/StorefrontHeader';
import { getProductImage } from '../utils/productImages';
import './Shop.css';
import './ProductDetail.css';

const ASSET_BASE = '/watches-template';

const formatCurrency = (value) =>
    new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        maximumFractionDigits: 0,
    }).format(Number(value || 0));

const unwrapProduct = (data) => data?.product || data?.item || data?.data || data;

const getCategoryLabel = (product) => product?.category?.name || 'Đồng hồ';

const ProductDetailHeader = ({ totalItems }) => {
    const navigate = useNavigate();
    const { user, logout, isAdmin } = useAuth();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <header className="watch-buyer-header product-detail-header">
            <div className="watch-buyer-header__top product-detail-header__top">
                <Link to="/shop" className="watch-buyer-brand">
                    <img src={`${ASSET_BASE}/logo.png`} alt="Watches Shop" />
                    <span>Thế giới đồng hồ chính hãng</span>
                </Link>

                <Link to="/shop" className="product-detail-header__back">
                    <i className="fas fa-arrow-left" aria-hidden="true"></i>
                    <span>Tiếp tục mua sắm</span>
                </Link>

                <div className="watch-buyer-tools">
                    <a href="tel:02439918668" className="watch-buyer-tool">
                        <i className="fas fa-headset" aria-hidden="true"></i>
                        <span>
                            <small>Gọi ngay</small>
                            <strong>024.3991.8668</strong>
                        </span>
                    </a>
                    <Link to="/my-orders" className="watch-buyer-icon" title="Đơn hàng và hóa đơn của tôi">
                        <i className="fas fa-receipt" aria-hidden="true"></i>
                    </Link>
                    {isAdmin() && (
                        <Link to="/dashboard" className="watch-buyer-icon" title="Quản trị">
                            <i className="fas fa-gauge-high" aria-hidden="true"></i>
                        </Link>
                    )}
                    <Link to="/checkout" className="watch-buyer-cart" title="Giỏ hàng và thanh toán">
                        <span>{totalItems}</span>
                        <i className="fas fa-cart-shopping" aria-hidden="true"></i>
                    </Link>
                    <button type="button" className="watch-buyer-account" onClick={handleLogout} title="Đăng xuất">
                        <i className="far fa-user" aria-hidden="true"></i>
                        <span>{user?.name || user?.username || 'Tài khoản'}</span>
                    </button>
                </div>
            </div>
        </header>
    );
};

const ProductDetail = () => {
    const { id } = useParams();
    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [quantity, setQuantity] = useState(1);
    const [adding, setAdding] = useState(false);
    const [notice, setNotice] = useState('');
    const { addToCart, getTotalItems } = useCart();

    useEffect(() => {
        let isMounted = true;

        const loadProduct = async () => {
            setLoading(true);
            setError('');
            setNotice('');

            try {
                const response = await productApi.getById(id);
                const nextProduct = unwrapProduct(response.data);

                if (!nextProduct?.id) {
                    throw new Error('Product not found');
                }

                if (isMounted) {
                    setProduct(nextProduct);
                    setQuantity(1);
                }
            } catch (loadError) {
                console.error('Không thể tải chi tiết sản phẩm:', loadError);
                if (isMounted) {
                    setProduct(null);
                    setError(loadError.response?.status === 404
                        ? 'Không tìm thấy sản phẩm này.'
                        : 'Không thể tải chi tiết sản phẩm. Vui lòng thử lại.');
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        loadProduct();
        window.scrollTo({ top: 0, behavior: 'smooth' });

        return () => {
            isMounted = false;
        };
    }, [id]);

    const stock = Number(product?.stock || 0);
    const isOutOfStock = stock <= 0;
    const maxQuantity = isOutOfStock ? 1 : stock;
    const imageUrl = useMemo(() => (product ? getProductImage(product) : ''), [product]);

    const specificationItems = useMemo(() => {
        if (!product) return [];

        return [
            { label: 'Danh mục', value: getCategoryLabel(product) },
            { label: 'Thương hiệu', value: product.manufacturer?.name },
            { label: 'Loại sản phẩm', value: product.productType?.name },
            { label: 'Màu sắc', value: product.color?.name },
            { label: 'Kích thước', value: product.size?.name },
            { label: 'Tồn kho', value: `${stock} sản phẩm` },
        ].filter((item) => item.value);
    }, [product, stock]);

    const clampQuantity = (value) => {
        const parsedValue = Number(value);
        const nextValue = Number.isFinite(parsedValue) ? Math.trunc(parsedValue) : 1;
        return Math.min(Math.max(nextValue, 1), maxQuantity);
    };

    const handleAddToCart = () => {
        if (!product || isOutOfStock) return;

        setAdding(true);
        window.setTimeout(() => {
            addToCart({ ...product, imageUrl }, quantity);
            setAdding(false);
            setNotice(`${product.name} đã được thêm vào giỏ hàng.`);
            window.setTimeout(() => setNotice(''), 2200);
        }, 220);
    };

    return (
        <div className="watch-shop-page product-detail-shell">
            <StorefrontHeader activeNav="detail" />

            <main className="product-detail-main">
                {notice && (
                    <div className="watch-toast">
                        <i className="fas fa-check-circle" aria-hidden="true"></i>
                        {notice}
                    </div>
                )}

                {loading ? (
                    <div className="watch-loading">
                        <div className="spinner-border" role="status" aria-label="Đang tải"></div>
                    </div>
                ) : error ? (
                    <div className="watch-empty product-detail-state">
                        <i className="far fa-clock" aria-hidden="true"></i>
                        <strong>{error}</strong>
                        <span>Quay lại cửa hàng để chọn sản phẩm khác.</span>
                        <Link to="/shop" className="watch-button watch-button--muted">
                            <i className="fas fa-arrow-left" aria-hidden="true"></i>
                            <span>Về cửa hàng</span>
                        </Link>
                    </div>
                ) : (
                    <>
                        <nav className="product-detail-breadcrumb" aria-label="Đường dẫn">
                            <Link to="/shop">Cửa hàng</Link>
                            <i className="fas fa-chevron-right" aria-hidden="true"></i>
                            <span>{product.name}</span>
                        </nav>

                        <section className="product-detail-hero">
                            <div className="product-detail-gallery">
                                <div className="product-detail-image">
                                    <img src={imageUrl} alt={product.name} />
                                    <span className={isOutOfStock ? 'watch-badge watch-badge--danger' : 'watch-badge'}>
                                        {isOutOfStock ? 'Hết hàng' : 'Còn hàng'}
                                    </span>
                                </div>
                            </div>

                            <div className="product-detail-info">
                                <div className="watch-product__meta product-detail-meta">
                                    <span>{getCategoryLabel(product)}</span>
                                    <span>{product.manufacturer?.name || 'Watches Shop'}</span>
                                </div>

                                <h1>{product.name}</h1>
                                <p className="product-detail-description">
                                    {product.description || 'Thiết kế đồng hồ tinh gọn, phù hợp sử dụng hằng ngày.'}
                                </p>

                                <div className="product-detail-price">
                                    <small>Giá bán</small>
                                    <strong>{formatCurrency(product.price)}</strong>
                                </div>

                                <div className={`product-detail-stock ${isOutOfStock ? 'product-detail-stock--danger' : ''}`}>
                                    <i className={isOutOfStock ? 'fas fa-circle-xmark' : 'fas fa-circle-check'} aria-hidden="true"></i>
                                    <span>{isOutOfStock ? 'Sản phẩm đã hết hàng' : `Còn ${stock} sản phẩm`}</span>
                                </div>

                                <div className="product-detail-purchase">
                                    <label>
                                        <span>Số lượng</span>
                                        <div className="product-detail-quantity">
                                            <button
                                                type="button"
                                                onClick={() => setQuantity((current) => clampQuantity(current - 1))}
                                                disabled={isOutOfStock || quantity <= 1}
                                                title="Giảm số lượng"
                                            >
                                                <i className="fas fa-minus" aria-hidden="true"></i>
                                            </button>
                                            <input
                                                type="number"
                                                min="1"
                                                max={maxQuantity}
                                                value={quantity}
                                                onChange={(event) => setQuantity(clampQuantity(event.target.value))}
                                                disabled={isOutOfStock}
                                                aria-label="Số lượng sản phẩm"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => setQuantity((current) => clampQuantity(current + 1))}
                                                disabled={isOutOfStock || quantity >= maxQuantity}
                                                title="Tăng số lượng"
                                            >
                                                <i className="fas fa-plus" aria-hidden="true"></i>
                                            </button>
                                        </div>
                                    </label>

                                    <div className="product-detail-actions">
                                        <button
                                            type="button"
                                            className="watch-button watch-button--primary"
                                            onClick={handleAddToCart}
                                            disabled={isOutOfStock || adding}
                                        >
                                            <i className={adding ? 'fas fa-spinner fa-spin' : 'fas fa-bag-shopping'} aria-hidden="true"></i>
                                            <span>{adding ? 'Đang thêm' : 'Thêm vào giỏ'}</span>
                                        </button>
                                        <Link to="/checkout" className="watch-button watch-button--muted">
                                            <i className="fas fa-cart-shopping" aria-hidden="true"></i>
                                            <span>Thanh toán</span>
                                        </Link>
                                    </div>
                                </div>
                            </div>
                        </section>

                        <section className="product-detail-panels" aria-label="Thông tin sản phẩm">
                            <article className="product-detail-panel">
                                <h2>Thông số sản phẩm</h2>
                                <dl className="product-detail-specs">
                                    {specificationItems.map((item) => (
                                        <div key={item.label}>
                                            <dt>{item.label}</dt>
                                            <dd>{item.value}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </article>

                            <article className="product-detail-panel product-detail-service">
                                <h2>Chính sách mua hàng</h2>
                                <ul>
                                    <li>
                                        <i className="fas fa-shield-halved" aria-hidden="true"></i>
                                        <span>Kiểm tra thông tin sản phẩm rõ ràng trước khi đặt hàng.</span>
                                    </li>
                                    <li>
                                        <i className="fas fa-truck-fast" aria-hidden="true"></i>
                                        <span>Đơn hàng được xử lý qua giỏ hàng và hóa đơn của tài khoản.</span>
                                    </li>
                                    <li>
                                        <i className="fas fa-headset" aria-hidden="true"></i>
                                        <span>Liên hệ cửa hàng để được tư vấn về kích thước, màu sắc và tồn kho.</span>
                                    </li>
                                </ul>
                            </article>
                        </section>
                    </>
                )}
            </main>
        </div>
    );
};

export default ProductDetail;
