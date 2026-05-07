import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import './MainLayout.css';

const MainLayout = ({ children }) => {
    const location = useLocation();
    const navigate = useNavigate();
    const { user, logout, isAdmin } = useAuth();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const isActive = (path) => (location.pathname === path ? 'active' : '');
    const isStorefront = location.pathname.startsWith('/shop') || location.pathname === '/checkout';

    const userLinks = [
        { to: '/shop', icon: 'fa-bag-shopping', label: 'Cửa hàng' },
        { to: '/checkout', icon: 'fa-cart-shopping', label: 'Thanh toán' },
        { to: '/my-orders', icon: 'fa-receipt', label: 'Hóa đơn của tôi' },
    ];

    const adminLinks = [
        { to: '/shop', icon: 'fa-bag-shopping', label: 'Cửa hàng' },
        { to: '/checkout', icon: 'fa-cart-shopping', label: 'Thanh toán' },
        { to: '/dashboard', icon: 'fa-gauge-high', label: 'Bảng điều khiển' },
        { to: '/products', icon: 'fa-box', label: 'Sản phẩm' },
        { to: '/categories', icon: 'fa-tags', label: 'Danh mục' },
        { to: '/manufacturers', icon: 'fa-industry', label: 'Thương hiệu' },
        { to: '/bills', icon: 'fa-file-invoice', label: 'Hóa đơn / Đơn hàng' },
        { to: '/users', icon: 'fa-users', label: 'Người dùng' },
    ];

    const links = isAdmin() ? adminLinks : userLinks;

    if (isStorefront) {
        return (
            <div className="base-shell base-shell--storefront">
                <main className="base-storefront-main">
                    {children}
                </main>
            </div>
        );
    }

    return (
        <div className="base-shell">
            <header className="base-topbar">
                <Link to="/shop" className="base-brand">
                    <img src="/watches-template/logo.png" alt="Watches Shop" />
                    <span>BaseCore Sales</span>
                </Link>

                <div className="base-userbar">
                    <span className="base-userbar__identity">
                        <i className="far fa-user" aria-hidden="true"></i>
                        {user?.name || user?.username}
                    </span>
                    <button type="button" onClick={handleLogout} className="base-logout">
                        <i className="fas fa-right-from-bracket" aria-hidden="true"></i>
                        <span>Đăng xuất</span>
                    </button>
                </div>
            </header>

            <div className="base-layout">
                <aside className="base-sidebar" aria-label="Điều hướng chính">
                    <div className="base-sidebar__user">
                        <i className="fas fa-user-circle" aria-hidden="true"></i>
                        <span>
                            <strong>{user?.name || user?.username}</strong>
                            <small>{isAdmin() ? 'Quản trị viên' : 'Khách hàng'}</small>
                        </span>
                    </div>

                    <nav className="base-nav">
                        {links.map((item) => (
                            <Link key={item.to} to={item.to} className={`base-nav__link ${isActive(item.to)}`}>
                                <i className={`fas ${item.icon}`} aria-hidden="true"></i>
                                <span>{item.label}</span>
                            </Link>
                        ))}
                    </nav>
                </aside>

                <main className="base-main">
                    {children}
                </main>
            </div>

            <footer className="base-footer">
                <span>Copyright 2026 BaseCore Sales</span>
                <span>Watches Shop</span>
            </footer>
        </div>
    );
};

export default MainLayout;
