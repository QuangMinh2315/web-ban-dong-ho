import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useCart } from '../contexts/CartContext';
import '../pages/Shop.css';

const ASSET_BASE = '/watches-template';

const DEFAULT_NAV_ITEMS = [
    { key: 'men', label: 'ĐỒNG HỒ NAM' },
    { key: 'women', label: 'ĐỒNG HỒ NỮ' },
    { key: 'couple', label: 'ĐỒNG HỒ ĐÔI' },
    { key: 'smart', label: 'ĐỒNG HỒ THÔNG MINH' },
    { key: 'accessories', label: 'PHỤ KIỆN ĐỒNG HỒ' },
    { key: 'other', label: 'SẢN PHẨM KHÁC' },
];

const StorefrontHeader = ({
    keyword,
    activeNav = '',
    visibleCategories = [],
    extraNavItems = [],
    getCategoryLabel = (category) => category?.name || 'ĐỒNG HỒ',
    onSearchSubmit,
    onKeywordChange,
    onSearchFocus,
    onSearchBlur,
    onSearchKeyDown,
    searchSuggestionsNode,
    onAllClick,
    onCategoryClick,
    onExtraNavClick,
    onNewsClick,
}) => {
    const navigate = useNavigate();
    const { user, logout, isAdmin } = useAuth();
    const { getTotalItems } = useCart();
    const [fallbackKeyword, setFallbackKeyword] = useState('');
    const searchValue = keyword ?? fallbackKeyword;

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleSearchSubmit = (event) => {
        if (onSearchSubmit) {
            onSearchSubmit(event);
            return;
        }

        event.preventDefault();
        const nextKeyword = String(searchValue || '').trim();
        navigate(nextKeyword ? `/shop?keyword=${encodeURIComponent(nextKeyword)}` : '/shop');
    };

    const handleKeywordChange = (event) => {
        if (onKeywordChange) {
            onKeywordChange(event);
            return;
        }

        setFallbackKeyword(event.target.value);
    };

    const goToShop = () => {
        navigate('/shop');
    };

    const goToShopSection = (sectionId = 'watch-products') => {
        navigate(`/shop#${sectionId}`);
    };

    const handleAllClick = () => {
        if (onAllClick) {
            onAllClick();
            return;
        }

        goToShopSection();
    };

    const handleCategoryClick = (category) => {
        if (onCategoryClick) {
            onCategoryClick(category);
            return;
        }

        goToShopSection();
    };

    const handleExtraClick = (item) => {
        if (onExtraNavClick) {
            onExtraNavClick(item);
            return;
        }

        goToShopSection();
    };

    const handleNewsClick = () => {
        if (onNewsClick) {
            onNewsClick();
            return;
        }

        goToShopSection('watch-news');
    };

    return (
        <header className="watch-buyer-header">
            <div className="watch-buyer-header__top">
                <Link to="/shop" className="watch-buyer-brand">
                    <img src={`${ASSET_BASE}/logo.png`} alt="Watches Shop" />
                    <span>Thế giới đồng hồ chính hãng</span>
                </Link>

                <form className="watch-buyer-search" onSubmit={handleSearchSubmit}>
                    <div className="watch-search-field">
                        <input
                            type="search"
                            placeholder="Bạn muốn tìm ..."
                            value={searchValue}
                            onFocus={onSearchFocus}
                            onBlur={onSearchBlur}
                            onChange={handleKeywordChange}
                            onKeyDown={onSearchKeyDown}
                            aria-label="Tìm kiếm sản phẩm"
                            autoComplete="off"
                        />
                        {searchSuggestionsNode}
                    </div>
                    <button type="submit" title="Tìm kiếm">
                        <i className="fas fa-magnifying-glass" aria-hidden="true"></i>
                    </button>
                </form>

                <div className="watch-buyer-tools">
                    <a href="tel:02439918668" className="watch-buyer-tool">
                        <i className="fas fa-headset" aria-hidden="true"></i>
                        <span>
                            <small>Gọi ngay</small>
                            <strong>024.3991.8668</strong>
                        </span>
                    </a>
                    <button type="button" className="watch-buyer-icon" title="Địa chỉ cửa hàng">
                        <i className="fas fa-location-dot" aria-hidden="true"></i>
                    </button>
                    <Link to="/my-orders" className="watch-buyer-icon" title="Đơn hàng và hóa đơn của tôi">
                        <i className="fas fa-receipt" aria-hidden="true"></i>
                    </Link>
                    {isAdmin() && (
                        <Link to="/dashboard" className="watch-buyer-icon" title="Quản trị">
                            <i className="fas fa-gauge-high" aria-hidden="true"></i>
                        </Link>
                    )}
                    <Link to="/checkout" className="watch-buyer-cart" title="Giỏ hàng và thanh toán">
                        <span>{getTotalItems()}</span>
                        <i className="fas fa-cart-shopping" aria-hidden="true"></i>
                    </Link>
                    <button type="button" className="watch-buyer-account" onClick={handleLogout} title="Đăng xuất">
                        <i className="far fa-user" aria-hidden="true"></i>
                        <span>{user?.name || user?.username || 'Tài khoản'}</span>
                    </button>
                </div>
            </div>

            <nav className="watch-buyer-nav" aria-label="Danh mục mua hàng">
                <button
                    type="button"
                    className={`watch-buyer-nav__home ${activeNav === 'all' ? 'active' : ''}`}
                    onClick={goToShop}
                    title="Trang sản phẩm"
                >
                    <i className="fas fa-house" aria-hidden="true"></i>
                </button>
                <button type="button" className={activeNav === 'all' ? 'active' : ''} onClick={handleAllClick}>
                    Tất cả
                </button>

                {visibleCategories.length > 0 ? (
                    visibleCategories.slice(0, 6).map((category) => (
                        <button
                            type="button"
                            key={category.id}
                            className={activeNav === `category-${category.id}` ? 'active' : ''}
                            onClick={() => handleCategoryClick(category)}
                        >
                            {getCategoryLabel(category)}
                        </button>
                    ))
                ) : (
                    DEFAULT_NAV_ITEMS.map((item) => (
                        <button
                            type="button"
                            key={item.key}
                            className={activeNav === item.key ? 'active' : ''}
                            onClick={() => goToShopSection()}
                        >
                            {item.label}
                        </button>
                    ))
                )}

                {extraNavItems.map((item) => (
                    <button
                        type="button"
                        key={item.key}
                        className={activeNav === item.key ? 'active' : ''}
                        onClick={() => handleExtraClick(item)}
                    >
                        {item.label}
                    </button>
                ))}
                <button type="button" className={activeNav === 'news' ? 'active' : ''} onClick={handleNewsClick}>
                    Tin tức
                </button>
            </nav>
        </header>
    );
};

export default StorefrontHeader;
