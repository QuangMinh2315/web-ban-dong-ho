import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { categoryApi, masterDataApi, productApi } from '../services/api';
import { useCart } from '../contexts/CartContext';
import { useAuth } from '../contexts/AuthContext';
import { getProductImage } from '../utils/productImages';
import './Shop.css';

const ASSET_BASE = '/watches-template';

const CATEGORY_IMAGES = [
    'category-j-2.png',
    'category-j-5.png',
    'category-j-52.png',
];

const CATEGORY_LABELS = {
    'Luxury Watches': 'THƯƠNG HIỆU',
    'Sport Watches': 'ĐỒNG HỒ NAM',
    'Smart Watches': 'ĐỒNG HỒ NỮ',
    'Classic Watches': 'ĐỒNG HỒ ĐÔI',
    'Watch Accessories': 'SẢN PHẨM KHÁC',
};

const HIDDEN_CATEGORY_NAMES = ['Đồng hồ treo tường', 'Wall Clock'];

const EXTRA_NAV_ITEMS = [
    {
        key: 'other-products',
        label: 'SẢN PHẨM KHÁC',
        categoryNames: ['Sản phẩm khác', 'Watch Accessories'],
    },
];

const NEWS_ITEMS = [
    // {
    //     title: 'Cách chọn size đồng hồ phù hợp cổ tay',
    //     summary: 'Gợi ý chọn mặt 36mm, 40mm hay 42mm theo chu vi cổ tay và phong cách sử dụng.',
    //     icon: 'fas fa-ruler-combined',
    // },
    // {
    //     title: 'Bảo quản đồng hồ cơ đúng cách',
    //     summary: 'Những lưu ý khi lên cót, cất giữ, vệ sinh và dùng hộp xoay cho đồng hồ automatic.',
    //     icon: 'fas fa-rotate',
    // },
    // {
    //     title: 'Phân biệt kính sapphire và kính khoáng',
    //     summary: 'So sánh độ chống xước, độ trong và chi phí thay thế để chọn mẫu phù hợp ngân sách.',
    //     icon: 'far fa-gem',
    // },
];

const formatCurrency = (value) =>
    new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        maximumFractionDigits: 0,
    }).format(Number(value || 0));

const getPagedItems = (data) => {
    if (Array.isArray(data)) return data;
    return data?.items || data?.data || [];
};

const normalizeText = (value) =>
    String(value || '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toUpperCase()
        .trim();


const getCategoryLabel = (category) => CATEGORY_LABELS[category?.name] || category?.name || 'ĐỒNG HỒ';

const isHiddenCategory = (category) => {
    const categoryNames = [category?.name, getCategoryLabel(category)].map(normalizeText);
    return HIDDEN_CATEGORY_NAMES.map(normalizeText).some((name) => categoryNames.includes(name));
};

const toOptional = (value) => (value === '' || value === null ? undefined : value);

const toOptionalBoolean = (value) => {
    if (value === '' || value === undefined || value === null) return undefined;
    return value === true || value === 'true';
};

const Shop = () => {
    const navigate = useNavigate();
    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [loading, setLoading] = useState(true);
    const [keyword, setKeyword] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [productTypeId, setProductTypeId] = useState('');
    const [manufacturerId, setManufacturerId] = useState('');
    const [colorId, setColorId] = useState('');
    const [sizeId, setSizeId] = useState('');
    const [minPrice, setMinPrice] = useState('');
    const [maxPrice, setMaxPrice] = useState('');
    const [inStock, setInStock] = useState('');
    const [productTypes, setProductTypes] = useState([]);
    const [manufacturers, setManufacturers] = useState([]);
    const [colors, setColors] = useState([]);
    const [sizes, setSizes] = useState([]);
    const [page, setPage] = useState(1);
    const [pageSize] = useState(12);
    const [totalPages, setTotalPages] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [addingToCart, setAddingToCart] = useState(null);
    const [notice, setNotice] = useState('');
    const [loadError, setLoadError] = useState('');
    const [activeNav, setActiveNav] = useState('all');
    const [suggestionProducts, setSuggestionProducts] = useState([]);
    const [activeSearchBox, setActiveSearchBox] = useState('');
    const [activeSuggestionIndex, setActiveSuggestionIndex] = useState(0);

    const { addToCart, getTotalItems } = useCart();
    const { user, logout, isAdmin } = useAuth();

    useEffect(() => {
        loadCategories();
        loadMasterData();
        loadSearchSuggestions();
    }, []);

    useEffect(() => {
        loadProducts();
    }, [page]);

    const visibleCategories = useMemo(() => {
        const seen = new Set();
        return categories.filter((category) => {
            if (isHiddenCategory(category)) return false;

            const key = normalizeText(getCategoryLabel(category));
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }, [categories]);

    const featuredCategories = useMemo(() => {
        const source = visibleCategories.length > 0
            ? visibleCategories.slice(0, 3)
            : [
                { id: 'men', name: 'ĐỒNG HỒ NAM', description: 'Các mẫu đồng hồ nam bán chạy' },
                { id: 'women', name: 'ĐỒNG HỒ NỮ', description: 'Thiết kế thanh lịch cho nữ' },
                { id: 'couple', name: 'ĐỒNG HỒ ĐÔI', description: 'Bộ đôi đồng hồ làm quà tặng' },
            ];

        return source.map((category, index) => ({
            ...category,
            displayName: getCategoryLabel(category),
            imageUrl: `${ASSET_BASE}/${CATEGORY_IMAGES[index % CATEGORY_IMAGES.length]}`,
        }));
    }, [visibleCategories]);

    const extraNavItems = useMemo(() => {
        const currentLabels = visibleCategories.slice(0, 6).map((category) => normalizeText(getCategoryLabel(category)));
        return EXTRA_NAV_ITEMS.filter((item) => !currentLabels.includes(normalizeText(item.label)));
    }, [visibleCategories]);

    const searchSuggestions = useMemo(() => {
        const normalizedKeyword = normalizeText(keyword);
        if (normalizedKeyword.length < 1) return [];

        const source = suggestionProducts.length > 0 ? suggestionProducts : products;
        const scored = source
            .map((product) => {
                const name = product.name || '';
                const manufacturer = product.manufacturer?.name || '';
                const category = getCategoryLabel(product.category);
                const normalizedName = normalizeText(name);
                const normalizedManufacturer = normalizeText(manufacturer);
                const normalizedCategory = normalizeText(category);
                const isNameStart = normalizedName.startsWith(normalizedKeyword);
                const isManufacturerStart = normalizedManufacturer.startsWith(normalizedKeyword);
                const isMatch = isNameStart
                    || isManufacturerStart
                    || normalizedName.includes(normalizedKeyword)
                    || normalizedManufacturer.includes(normalizedKeyword)
                    || normalizedCategory.includes(normalizedKeyword);

                if (!isMatch) return null;

                return {
                    product,
                    score: isNameStart ? 0 : isManufacturerStart ? 1 : 2,
                };
            })
            .filter(Boolean)
            .sort((first, second) => first.score - second.score || first.product.name.localeCompare(second.product.name, 'vi'))
            .slice(0, 7);

        return scored.map((item) => item.product);
    }, [keyword, products, suggestionProducts]);

    useEffect(() => {
        setActiveSuggestionIndex((currentIndex) => {
            if (searchSuggestions.length === 0) return 0;
            return Math.min(currentIndex, searchSuggestions.length - 1);
        });
    }, [searchSuggestions.length]);

    const findCategoryByNames = (names = []) => {
        const normalizedNames = names.map(normalizeText);
        return visibleCategories.find((category) => {
            const categoryNames = [category.name, getCategoryLabel(category)].map(normalizeText);
            return normalizedNames.some((name) => categoryNames.includes(name));
        });
    };

    const loadCategories = async () => {
        try {
            const response = await categoryApi.getAll({ page: 1, pageSize: 500 });
            setCategories(getPagedItems(response.data));
        } catch (error) {
            console.error('Không thể tải danh mục:', error);
        }
    };

    const loadMasterData = async () => {
        try {
            const response = await masterDataApi.getOptions();
            setProductTypes(response.data.productTypes || []);
            setManufacturers(response.data.manufacturers || []);
            setColors(response.data.colors || []);
            setSizes(response.data.sizes || []);
        } catch (error) {
            console.error('Không thể tải dữ liệu dùng chung:', error);
        }
    };

    const loadSearchSuggestions = async () => {
        try {
            const response = await productApi.search({ page: 1, pageSize: 500 });
            const items = getPagedItems(response.data).filter((product) => !isHiddenCategory(product.category));
            setSuggestionProducts(items);
        } catch (error) {
            console.error('Không thể tải gợi ý tìm kiếm:', error);
        }
    };

    const buildSearchParams = (overrides = {}) => ({
        keyword: toOptional(overrides.keyword ?? keyword),
        categoryId: toOptional(overrides.categoryId ?? categoryId),
        productTypeId: toOptional(overrides.productTypeId ?? productTypeId),
        manufacturerId: toOptional(overrides.manufacturerId ?? manufacturerId),
        colorId: toOptional(overrides.colorId ?? colorId),
        sizeId: toOptional(overrides.sizeId ?? sizeId),
        minPrice: toOptional(overrides.minPrice ?? minPrice),
        maxPrice: toOptional(overrides.maxPrice ?? maxPrice),
        inStock: toOptionalBoolean(overrides.inStock ?? inStock),
        page: overrides.page ?? page,
        pageSize,
    });

    const loadProducts = async (overrides = {}) => {
        setLoading(true);
        setLoadError('');
        try {
            const response = await productApi.search(buildSearchParams(overrides));
            const items = getPagedItems(response.data).filter((product) => !isHiddenCategory(product.category));
            const count = response.data?.totalCount
                || response.data?.totalItems
                || response.data?.total
                || items.length;

            setProducts(items);
            setTotalCount(count);
            setTotalPages(response.data?.totalPages || Math.ceil(count / pageSize) || 0);
        } catch (error) {
            console.error('Không thể tải sản phẩm:', error);
            setLoadError('Không thể tải danh sách sản phẩm. Vui lòng kiểm tra API hoặc đăng nhập lại.');
            setProducts([]);
            setTotalCount(0);
            setTotalPages(0);
        } finally {
            setLoading(false);
        }
    };

    const scrollToSection = (sectionId) => {
        window.setTimeout(() => {
            document.getElementById(sectionId)?.scrollIntoView({
                behavior: 'smooth',
                block: 'start',
            });
        }, 80);
    };

    const clearProductFilters = (selectedCategoryId = '') => {
        setKeyword('');
        setCategoryId(selectedCategoryId);
        setProductTypeId('');
        setManufacturerId('');
        setColorId('');
        setSizeId('');
        setMinPrice('');
        setMaxPrice('');
        setInStock('');
    };

    const handleSearch = (event) => {
        event.preventDefault();
        setActiveSearchBox('');
        setActiveNav('products');
        if (page !== 1) {
            setPage(1);
            return;
        }
        loadProducts({ page: 1 });
    };

    const handleKeywordChange = (event, boxName) => {
        setKeyword(event.target.value);
        setActiveSearchBox(boxName);
        setActiveSuggestionIndex(0);
    };

    const handleSearchKeyDown = (event, boxName) => {
        if (event.key === 'Escape') {
            setActiveSearchBox('');
            return;
        }

        if (searchSuggestions.length === 0) return;

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            setActiveSearchBox(boxName);
            setActiveSuggestionIndex((currentIndex) => Math.min(currentIndex + 1, searchSuggestions.length - 1));
            return;
        }

        if (event.key === 'ArrowUp') {
            event.preventDefault();
            setActiveSearchBox(boxName);
            setActiveSuggestionIndex((currentIndex) => Math.max(currentIndex - 1, 0));
            return;
        }

        if (event.key === 'Enter' && activeSearchBox === boxName) {
            const selectedProduct = searchSuggestions[activeSuggestionIndex];
            if (selectedProduct) {
                event.preventDefault();
                applySearchSuggestion(selectedProduct);
            }
        }
    };

    const applySearchSuggestion = (product) => {
        const nextKeyword = product.name || '';
        setKeyword(nextKeyword);
        setActiveSearchBox('');
        setActiveNav('products');

        if (page !== 1) {
            setPage(1);
        }

        loadProducts({ keyword: nextKeyword, page: 1 });
        scrollToSection('watch-products');
    };

    const handleResetFilters = () => {
        const emptyFilters = {
            keyword: '',
            categoryId: '',
            productTypeId: '',
            manufacturerId: '',
            colorId: '',
            sizeId: '',
            minPrice: '',
            maxPrice: '',
            inStock: '',
            page: 1,
        };

        clearProductFilters('');
        setActiveNav('all');

        if (page !== 1) {
            setPage(1);
        } else {
            loadProducts(emptyFilters);
        }
    };

    const applyCategory = (nextCategoryId, navKey) => {
        const selectedCategoryId = String(nextCategoryId || '');
        clearProductFilters(selectedCategoryId);
        setActiveNav(navKey || (selectedCategoryId ? `category-${selectedCategoryId}` : 'all'));
        if (page !== 1) {
            setPage(1);
        } else {
            loadProducts({
                keyword: '',
                categoryId: selectedCategoryId,
                productTypeId: '',
                manufacturerId: '',
                colorId: '',
                sizeId: '',
                minPrice: '',
                maxPrice: '',
                inStock: '',
                page: 1,
            });
        }
        scrollToSection('watch-products');
    };

    const applyExtraNavItem = (item) => {
        const matchedCategory = findCategoryByNames([item.label, ...(item.categoryNames || [])]);
        applyCategory(matchedCategory?.id || '', item.key);
    };

    const showNews = () => {
        setActiveNav('news');
        scrollToSection('watch-news');
    };

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const handleAddToCart = (product, index) => {
        const productImage = getProductImage(product, index);

        setAddingToCart(product.id);
        setTimeout(() => {
            const result = addToCart({ ...product, imageUrl: productImage }, 1);
            setAddingToCart(null);
            setNotice(result?.message || `${product.name} đã được thêm vào giỏ hàng.`);
            window.setTimeout(() => setNotice(''), 2200);
        }, 250);
    };

    const renderSearchSuggestions = (boxName) => {
        if (activeSearchBox !== boxName || searchSuggestions.length === 0) return null;

        return (
            <div className="watch-search-suggestions">
                {searchSuggestions.map((product, index) => (
                    <button
                        type="button"
                        key={product.id}
                        className={`watch-search-suggestion ${activeSuggestionIndex === index ? 'active' : ''}`}
                        aria-selected={activeSuggestionIndex === index}
                        onMouseEnter={() => setActiveSuggestionIndex(index)}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => applySearchSuggestion(product)}
                    >
                        <img src={getProductImage(product)} alt="" />
                        <span>
                            <strong>{product.name}</strong>
                            <small>{product.manufacturer?.name || getCategoryLabel(product.category)}</small>
                        </span>
                        <em>{formatCurrency(product.price)}</em>
                    </button>
                ))}
            </div>
        );
    };

    const renderPagination = () => {
        if (totalPages <= 1) return null;

        const windowSize = 5;
        const start = Math.max(1, Math.min(page - 2, totalPages - windowSize + 1));
        const end = Math.min(totalPages, start + windowSize - 1);
        const visiblePages = Array.from({ length: end - start + 1 }, (_, index) => start + index);

        return (
            <nav className="watch-pagination" aria-label="Phân trang sản phẩm">
                <button
                    type="button"
                    className="watch-page-button"
                    onClick={() => setPage(page - 1)}
                    disabled={page === 1}
                >
                    <i className="fas fa-chevron-left" aria-hidden="true"></i>
                    <span>Trước</span>
                </button>
                {visiblePages.map((item) => (
                    <button
                        key={item}
                        type="button"
                        className={`watch-page-number ${page === item ? 'active' : ''}`}
                        onClick={() => setPage(item)}
                    >
                        {item}
                    </button>
                ))}
                <button
                    type="button"
                    className="watch-page-button"
                    onClick={() => setPage(page + 1)}
                    disabled={page === totalPages}
                >
                    <span>Sau</span>
                    <i className="fas fa-chevron-right" aria-hidden="true"></i>
                </button>
            </nav>
        );
    };

    return (
        <div className="watch-shop-page">
            <header className="watch-buyer-header">
                <div className="watch-buyer-header__top">
                    <Link to="/shop" className="watch-buyer-brand">
                        <img src={`${ASSET_BASE}/logo.png`} alt="Watches Shop" />
                        <span>Thế giới đồng hồ chính hãng</span>
                    </Link>

                    <form className="watch-buyer-search" onSubmit={handleSearch}>
                        <div className="watch-search-field">
                            <input
                                type="search"
                                placeholder="Bạn muốn tìm ..."
                                value={keyword}
                                onFocus={() => {
                                    setActiveSearchBox('header');
                                    setActiveSuggestionIndex(0);
                                }}
                                onBlur={() => window.setTimeout(() => setActiveSearchBox(''), 120)}
                                onChange={(event) => handleKeywordChange(event, 'header')}
                                onKeyDown={(event) => handleSearchKeyDown(event, 'header')}
                                aria-label="Tìm kiếm sản phẩm"
                                autoComplete="off"
                            />
                            {renderSearchSuggestions('header')}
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
                        onClick={() => applyCategory('', 'all')}
                        title="Trang sản phẩm"
                    >
                        <i className="fas fa-house" aria-hidden="true"></i>
                    </button>
                    <button type="button" className={activeNav === 'all' ? 'active' : ''} onClick={() => applyCategory('', 'all')}>
                        Tất cả
                    </button>
                    {visibleCategories.slice(0, 6).map((category) => (
                        <button
                            type="button"
                            key={category.id}
                            className={activeNav === `category-${category.id}` ? 'active' : ''}
                            onClick={() => applyCategory(category.id, `category-${category.id}`)}
                        >
                            {getCategoryLabel(category)}
                        </button>
                    ))}
                    {extraNavItems.map((item) => (
                        <button
                            type="button"
                            key={item.key}
                            className={activeNav === item.key ? 'active' : ''}
                            onClick={() => applyExtraNavItem(item)}
                        >
                            {item.label}
                        </button>
                    ))}
                    <button type="button" className={activeNav === 'news' ? 'active' : ''} onClick={showNews}>
                        Tin tức
                    </button>
                </nav>
            </header>

            <section className="watch-hero">
                <div className="watch-hero__copy">
                    <img src={`${ASSET_BASE}/logo.png`} alt="Watches Shop" className="watch-hero__logo" />
                    <span className="watch-eyebrow">Premium watch collection</span>
                    <h1>Watches Shop</h1>
                    <p>
                        Bộ sưu tập đồng hồ cao cấp, thể thao và cổ điển với hình ảnh sắc nét,
                        thông tin rõ ràng và trải nghiệm mua hàng gọn gàng.
                    </p>
                    <div className="watch-hero__actions">
                        <a href="#watch-products" className="watch-button watch-button--primary">
                            <i className="fas fa-clock" aria-hidden="true"></i>
                            <span>Xem bộ sưu tập</span>
                        </a>
                        <Link to="/checkout" className="watch-button watch-button--ghost">
                            <i className="fas fa-shopping-bag" aria-hidden="true"></i>
                            <span>Giỏ hàng</span>
                            {getTotalItems() > 0 && <strong>{getTotalItems()}</strong>}
                        </Link>
                        <Link to="/my-orders" className="watch-button watch-button--link">
                            <i className="fas fa-receipt" aria-hidden="true"></i>
                            <span>Hóa đơn</span>
                        </Link>
                    </div>
                </div>
                <div className="watch-hero__media" aria-hidden="true">
                    <div className="watch-hero__disc">
                        <img src={`${ASSET_BASE}/hero-watch-1.png`} alt="" />
                    </div>
                    <div className="watch-hero__disc watch-hero__disc--offset">
                        <img src={`${ASSET_BASE}/hero-watch-2.png`} alt="" />
                    </div>
                </div>
            </section>

            <section className="watch-categories" aria-label="Danh mục nổi bật">
                {featuredCategories.map((category, index) => (
                    <button
                        type="button"
                        key={category.id}
                        className="watch-category"
                        onClick={() => {
                            if (visibleCategories.length === 0) return;
                            applyCategory(category.id, `category-${category.id}`);
                        }}
                    >
                        <span>
                            <small>0{index + 1}</small>
                            <strong>{category.displayName || getCategoryLabel(category)}</strong>
                            <em>{category.description || 'Bộ sưu tập đồng hồ chọn lọc'}</em>
                        </span>
                        <img src={category.imageUrl} alt="" />
                    </button>
                ))}
            </section>

            <section id="watch-products" className="watch-content">
                <div className="watch-section-heading">
                    <div>
                        <span className="watch-eyebrow">Collection</span>
                        <h2>Sản phẩm đồng hồ</h2>
                    </div>
                    <div className="watch-summary">
                        <strong>{totalCount}</strong>
                        <span>sản phẩm</span>
                    </div>
                </div>

                {notice && (
                    <div className="watch-toast" role="status">
                        <i className="fas fa-check" aria-hidden="true"></i>
                        {notice}
                    </div>
                )}

                <div className="watch-catalog-layout">
                <form className="watch-filter watch-filter--sidebar" onSubmit={handleSearch}>
                    <div className="watch-filter__title">
                        <strong>Bộ lọc sản phẩm</strong>
                        <span>Chọn nhanh theo nhu cầu</span>
                    </div>

                    <label className="watch-filter__search">
                        <span>Tìm kiếm</span>
                        <i className="fas fa-search" aria-hidden="true"></i>
                        <div className="watch-search-field">
                            <input
                                type="text"
                                placeholder="Tên mẫu, loại, mô tả..."
                                value={keyword}
                                onFocus={() => {
                                    setActiveSearchBox('filter');
                                    setActiveSuggestionIndex(0);
                                }}
                                onBlur={() => window.setTimeout(() => setActiveSearchBox(''), 120)}
                                onChange={(event) => handleKeywordChange(event, 'filter')}
                                onKeyDown={(event) => handleSearchKeyDown(event, 'filter')}
                                autoComplete="off"
                            />
                            {renderSearchSuggestions('filter')}
                        </div>
                    </label>

                    <label>
                        <span>Danh mục</span>
                        <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
                            <option value="">Tất cả</option>
                            {visibleCategories.map((category) => (
                                <option key={category.id} value={category.id}>{getCategoryLabel(category)}</option>
                            ))}
                        </select>
                    </label>

                    <label>
                        <span>Loại</span>
                        <select value={productTypeId} onChange={(event) => setProductTypeId(event.target.value)}>
                            <option value="">Tất cả</option>
                            {productTypes.map((item) => (
                                <option key={item.id} value={item.id}>{item.name}</option>
                            ))}
                        </select>
                    </label>

                    <label>
                        <span>Thương hiệu</span>
                        <select value={manufacturerId} onChange={(event) => setManufacturerId(event.target.value)}>
                            <option value="">Tất cả</option>
                            {manufacturers.map((item) => (
                                <option key={item.id} value={item.id}>{item.name}</option>
                            ))}
                        </select>
                    </label>

                    <label>
                        <span>Màu</span>
                        <select value={colorId} onChange={(event) => setColorId(event.target.value)}>
                            <option value="">Tất cả</option>
                            {colors.map((item) => (
                                <option key={item.id} value={item.id}>{item.name}</option>
                            ))}
                        </select>
                    </label>

                    <label>
                        <span>Kích thước</span>
                        <select value={sizeId} onChange={(event) => setSizeId(event.target.value)}>
                            <option value="">Tất cả</option>
                            {sizes.map((item) => (
                                <option key={item.id} value={item.id}>{item.name}</option>
                            ))}
                        </select>
                    </label>

                    <label>
                        <span>Giá từ</span>
                        <input
                            type="number"
                            min="0"
                            value={minPrice}
                            onChange={(event) => setMinPrice(event.target.value)}
                            placeholder="0"
                        />
                    </label>

                    <label>
                        <span>Giá đến</span>
                        <input
                            type="number"
                            min="0"
                            value={maxPrice}
                            onChange={(event) => setMaxPrice(event.target.value)}
                            placeholder="50000000"
                        />
                    </label>

                    <label>
                        <span>Tồn kho</span>
                        <select value={inStock} onChange={(event) => setInStock(event.target.value)}>
                            <option value="">Tất cả</option>
                            <option value="true">Còn hàng</option>
                            <option value="false">Hết hàng</option>
                        </select>
                    </label>

                    <div className="watch-filter__actions">
                        <button type="submit" className="watch-button watch-button--primary">
                            <i className="fas fa-filter" aria-hidden="true"></i>
                            <span>Lọc</span>
                        </button>
                        <button type="button" className="watch-button watch-button--muted" onClick={handleResetFilters}>
                            <i className="fas fa-rotate-left" aria-hidden="true"></i>
                            <span>Reset</span>
                        </button>
                    </div>
                </form>

                <div className="watch-catalog-results">
                {loadError && <div className="watch-error">{loadError}</div>}

                {loading ? (
                    <div className="watch-loading">
                        <div className="spinner-border" role="status" aria-label="Đang tải"></div>
                    </div>
                ) : (
                    <>
                        <div className="watch-grid">
                            {products.length === 0 && !loadError && (
                                <div className="watch-empty">
                                    <i className="far fa-clock" aria-hidden="true"></i>
                                    <strong>Không có sản phẩm phù hợp</strong>
                                    <span>Thử bỏ bớt bộ lọc hoặc kiểm tra lại từ khóa.</span>
                                </div>
                            )}

                            {products.map((product, index) => {
                                const imageUrl = getProductImage(product, index);
                                const isOutOfStock = Number(product.stock || 0) <= 0;
                                const productDetailPath = `/shop/products/${product.id}`;

                                return (
                                    <article key={product.id} className="watch-product">
                                        <Link
                                            to={productDetailPath}
                                            className="watch-product__click-target"
                                            aria-label={`Xem chi tiết ${product.name}`}
                                        />
                                        <div className="watch-product__image">
                                            <img src={imageUrl} alt={product.name} />
                                            <span className={isOutOfStock ? 'watch-badge watch-badge--danger' : 'watch-badge'}>
                                                {isOutOfStock ? 'Hết hàng' : 'Còn hàng'}
                                            </span>
                                        </div>
                                        <div className="watch-product__body">
                                            <div className="watch-product__meta">
                                                <span>{getCategoryLabel(product.category)}</span>
                                                <span>{product.manufacturer?.name || 'Watches Shop'}</span>
                                            </div>
                                            <h3>{product.name}</h3>
                                            <p>{product.description || 'Thiết kế đồng hồ tinh gọn, phù hợp sử dụng hằng ngày.'}</p>
                                            <div className="watch-product__specs">
                                                <span>{product.productType?.name || 'Classic'}</span>
                                                <span>{product.color?.name || 'Đen'}</span>
                                                <span>{product.size?.name || '40mm'}</span>
                                            </div>
                                            <div className="watch-product__footer">
                                                <div>
                                                    <small>Giá bán</small>
                                                    <strong>{formatCurrency(product.price)}</strong>
                                                </div>
                                                <button
                                                    type="button"
                                                    className="watch-cart-button"
                                                    onClick={() => handleAddToCart(product, index)}
                                                    disabled={isOutOfStock || addingToCart === product.id}
                                                    title={isOutOfStock ? 'Sản phẩm đã hết hàng' : 'Thêm vào giỏ hàng'}
                                                >
                                                    <i className={addingToCart === product.id ? 'fas fa-spinner fa-spin' : 'fas fa-bag-shopping'} aria-hidden="true"></i>
                                                    <span>{addingToCart === product.id ? 'Đang thêm' : 'Thêm'}</span>
                                                </button>
                                            </div>
                                            <Link to={productDetailPath} className="watch-product__detail-link">
                                                <span>Xem chi tiết</span>
                                                <i className="fas fa-arrow-right" aria-hidden="true"></i>
                                            </Link>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>

                        {renderPagination()}
                    </>
                )}
                </div>
                </div>
            </section>

            {/* <section id="watch-news" className="watch-news" aria-label="Tin tức đồng hồ">
                <div className="watch-section-heading">
                    <div>
                        <span className="watch-eyebrow">News</span>
                        <h2>Tin tức đồng hồ</h2>
                    </div>
                </div>
                <div className="watch-news-grid">
                    {NEWS_ITEMS.map((item) => (
                        <article key={item.title} className="watch-news-card">
                            <i className={item.icon} aria-hidden="true"></i>
                            <h3>{item.title}</h3>
                            <p>{item.summary}</p>
                            <button type="button" onClick={() => scrollToSection('watch-products')}>
                                Xem sản phẩm
                            </button>
                        </article>
                    ))}
                </div>
            </section> */}
        </div>
    );
};

export default Shop;
