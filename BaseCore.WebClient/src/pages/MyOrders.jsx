import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { orderApi } from '../services/api';
import ConfirmDialog from '../components/ConfirmDialog';

const STATUS_MAP = {
    Pending: { label: 'Chờ xử lý', color: 'warning' },
    Shipped: { label: 'Đang vận chuyển', color: 'primary' },
    Delivered: { label: 'Đã giao', color: 'success' },
    Cancelled: { label: 'Hủy đơn', color: 'danger' },
};

const PAGE_SIZE = 8;

const formatCurrency = (value) =>
    new Intl.NumberFormat('vi-VN', {
        style: 'currency',
        currency: 'VND',
        maximumFractionDigits: 0,
    }).format(Number(value || 0));

const formatDate = (value) => new Date(value).toLocaleString('vi-VN');

const escapeHtml = (value) =>
    String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

const MyOrders = () => {
    const location = useLocation();
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [selectedDetails, setSelectedDetails] = useState([]);
    const [detailLoading, setDetailLoading] = useState(false);
    const [cancelError, setCancelError] = useState('');
    const [cancelSuccess, setCancelSuccess] = useState('');
    const [page, setPage] = useState(1);
    const [autoOpenedInvoiceId, setAutoOpenedInvoiceId] = useState(null);
    const [cancelOrderId, setCancelOrderId] = useState(null);

    const invoiceIdFromQuery = useMemo(() => {
        const params = new URLSearchParams(location.search);
        const invoiceId = Number(params.get('invoice'));
        return Number.isFinite(invoiceId) && invoiceId > 0 ? invoiceId : null;
    }, [location.search]);

    const totalPages = Math.max(1, Math.ceil(orders.length / PAGE_SIZE));
    const pagedOrders = useMemo(() => {
        const start = (page - 1) * PAGE_SIZE;
        return orders.slice(start, start + PAGE_SIZE);
    }, [orders, page]);

    useEffect(() => {
        loadOrders();
    }, []);

    useEffect(() => {
        if (page > totalPages) {
            setPage(totalPages);
        }
    }, [page, totalPages]);

    useEffect(() => {
        if (!invoiceIdFromQuery || autoOpenedInvoiceId === invoiceIdFromQuery || orders.length === 0) return;

        const order = orders.find((item) => item.id === invoiceIdFromQuery);
        if (order) {
            setAutoOpenedInvoiceId(invoiceIdFromQuery);
            const orderPage = Math.max(1, Math.ceil((orders.indexOf(order) + 1) / PAGE_SIZE));
            setPage(orderPage);
            handleViewDetail(order);
        }
    }, [invoiceIdFromQuery, autoOpenedInvoiceId, orders]);

    const loadOrders = async () => {
        setLoading(true);
        try {
            const res = await orderApi.getMyOrders();
            const sorted = (res.data || []).sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate));
            setOrders(sorted);
        } catch (error) {
            console.error('Failed to load orders', error);
        } finally {
            setLoading(false);
        }
    };

    const handleViewDetail = async (order) => {
        setSelectedOrder(order);
        setSelectedDetails([]);
        setDetailLoading(true);
        try {
            const res = await orderApi.getById(order.id);
            setSelectedOrder(res.data?.order || order);
            setSelectedDetails(res.data?.details || []);
        } catch (error) {
            console.error('Failed to load order details', error);
            setSelectedDetails([]);
        } finally {
            setDetailLoading(false);
        }
    };

    const requestCancel = (orderId) => {
        setCancelOrderId(orderId);
    };

    const handleCancel = async () => {
        if (!cancelOrderId) return;
        const orderId = cancelOrderId;
        setCancelOrderId(null);
        setCancelError('');
        setCancelSuccess('');
        try {
            await orderApi.cancel(orderId);
            setCancelSuccess('Hủy đơn hàng thành công.');
            await loadOrders();
            if (selectedOrder?.id === orderId) setSelectedOrder(null);
        } catch (error) {
            setCancelError(error.response?.data?.message || 'Không thể hủy đơn hàng.');
        }
    };

    const printInvoice = () => {
        if (!selectedOrder) return;

        const rows = selectedDetails.map((detail, index) => {
            const productName = detail.product?.name || `Sản phẩm #${detail.productId}`;
            const lineTotal = Number(detail.quantity || 0) * Number(detail.unitPrice || 0);
            return `
                <tr>
                    <td>${index + 1}</td>
                    <td>${escapeHtml(productName)}</td>
                    <td class="number">${detail.quantity}</td>
                    <td class="number">${formatCurrency(detail.unitPrice)}</td>
                    <td class="number">${formatCurrency(lineTotal)}</td>
                </tr>
            `;
        }).join('');

        const invoiceWindow = window.open('', '_blank', 'width=920,height=720');
        if (!invoiceWindow) return;

        invoiceWindow.document.write(`
            <!doctype html>
            <html>
            <head>
                <meta charset="utf-8" />
                <title>Hóa đơn #${selectedOrder.id}</title>
                <style>
                    body { font-family: Arial, sans-serif; color: #171717; padding: 28px; }
                    .header { display: flex; justify-content: space-between; gap: 24px; border-bottom: 2px solid #171717; padding-bottom: 16px; margin-bottom: 20px; }
                    h1 { margin: 0 0 6px; font-size: 26px; }
                    .muted { color: #666; font-size: 13px; }
                    .info { display: grid; gap: 6px; margin-bottom: 18px; }
                    table { width: 100%; border-collapse: collapse; margin-top: 14px; }
                    th, td { border: 1px solid #d8d5cc; padding: 10px; font-size: 13px; text-align: left; }
                    th { background: #f1f0eb; }
                    .number { text-align: right; white-space: nowrap; }
                    .total { margin-top: 18px; display: flex; justify-content: flex-end; font-size: 18px; font-weight: 700; }
                    @media print { body { padding: 0; } }
                </style>
            </head>
            <body>
                <div class="header">
                    <div>
                        <h1>Watches Shop</h1>
                        <div class="muted">Hóa đơn bán hàng</div>
                    </div>
                    <div>
                        <strong>Hóa đơn #${selectedOrder.id}</strong><br />
                        <span class="muted">${formatDate(selectedOrder.orderDate)}</span>
                    </div>
                </div>
                <div class="info">
                    <div><strong>Trạng thái:</strong> ${escapeHtml(STATUS_MAP[selectedOrder.status]?.label || selectedOrder.status)}</div>
                    <div><strong>Địa chỉ giao hàng:</strong> ${escapeHtml(selectedOrder.shippingAddress)}</div>
                </div>
                <table>
                    <thead>
                        <tr>
                            <th>#</th>
                            <th>Sản phẩm</th>
                            <th class="number">Số lượng</th>
                            <th class="number">Đơn giá</th>
                            <th class="number">Thành tiền</th>
                        </tr>
                    </thead>
                    <tbody>${rows || '<tr><td colspan="5">Không có chi tiết sản phẩm</td></tr>'}</tbody>
                </table>
                <div class="total">Tổng cộng: ${formatCurrency(selectedOrder.totalAmount)}</div>
                <script>window.onload = () => { window.print(); };</script>
            </body>
            </html>
        `);
        invoiceWindow.document.close();
    };

    const renderPagination = () => {
        if (orders.length <= PAGE_SIZE) return null;

        const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

        return (
            <div className="d-flex justify-content-between align-items-center mt-3">
                <span className="text-muted">
                    Trang {page}/{totalPages} - Tổng {orders.length} hóa đơn
                </span>
                <ul className="pagination mb-0">
                    <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
                        <button type="button" className="page-link" onClick={() => setPage(page - 1)}>Trước</button>
                    </li>
                    {pages.map((item) => (
                        <li key={item} className={`page-item ${page === item ? 'active' : ''}`}>
                            <button type="button" className="page-link" onClick={() => setPage(item)}>{item}</button>
                        </li>
                    ))}
                    <li className={`page-item ${page === totalPages ? 'disabled' : ''}`}>
                        <button type="button" className="page-link" onClick={() => setPage(page + 1)}>Sau</button>
                    </li>
                </ul>
            </div>
        );
    };

    return (
        <div className="content-wrapper">
            <div className="content-header">
                <div className="container-fluid">
                    <div className="row mb-2">
                        <div className="col-sm-8">
                            <h1 className="m-0">
                                <i className="fas fa-file-invoice mr-2"></i>Đơn hàng và hóa đơn của tôi
                            </h1>
                        </div>
                    </div>
                </div>
            </div>

            <section className="content">
                <div className="container-fluid">
                    {cancelError && (
                        <div className="alert alert-danger alert-dismissible">
                            <button type="button" className="close" onClick={() => setCancelError('')}>
                                <span>&times;</span>
                            </button>
                            {cancelError}
                        </div>
                    )}
                    {cancelSuccess && (
                        <div className="alert alert-success alert-dismissible">
                            <button type="button" className="close" onClick={() => setCancelSuccess('')}>
                                <span>&times;</span>
                            </button>
                            {cancelSuccess}
                        </div>
                    )}

                    <div className="card">
                        <div className="card-header">
                            <h3 className="card-title">Danh sách hóa đơn</h3>
                            <div className="card-tools">
                                <button className="btn btn-sm btn-default" onClick={loadOrders}>
                                    <i className="fas fa-sync-alt mr-1"></i>Làm mới
                                </button>
                            </div>
                        </div>
                        <div className="card-body p-0">
                            {loading ? (
                                <div className="text-center py-5">
                                    <div className="spinner-border text-primary"></div>
                                </div>
                            ) : orders.length === 0 ? (
                                <div className="text-center py-5 text-muted">
                                    <i className="fas fa-file-invoice fa-3x mb-3 d-block"></i>
                                    <p>Bạn chưa có hóa đơn nào</p>
                                    <Link to="/shop" className="btn btn-primary">
                                        <i className="fas fa-store mr-1"></i>Tiếp tục mua sắm
                                    </Link>
                                </div>
                            ) : (
                                <div className="p-3">
                                    <table className="table table-striped table-hover mb-0">
                                        <thead>
                                            <tr>
                                                <th>Mã hóa đơn</th>
                                                <th>Ngày đặt</th>
                                                <th>Địa chỉ giao hàng</th>
                                                <th>Tổng tiền</th>
                                                <th>Trạng thái</th>
                                                <th>Thao tác</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {pagedOrders.map((order) => {
                                                const status = STATUS_MAP[order.status] || { label: order.status, color: 'secondary' };
                                                return (
                                                    <tr key={order.id}>
                                                        <td>#{order.id}</td>
                                                        <td>{formatDate(order.orderDate)}</td>
                                                        <td style={{ maxWidth: 240 }}>
                                                            <span title={order.shippingAddress} style={{
                                                                display: 'block',
                                                                overflow: 'hidden',
                                                                textOverflow: 'ellipsis',
                                                                whiteSpace: 'nowrap',
                                                            }}>
                                                                {order.shippingAddress}
                                                            </span>
                                                        </td>
                                                        <td className="font-weight-bold">{formatCurrency(order.totalAmount)}</td>
                                                        <td>
                                                            <span className={`badge badge-${status.color}`}>
                                                                {status.label}
                                                            </span>
                                                        </td>
                                                        <td>
                                                            <button
                                                                type="button"
                                                                className="btn btn-sm btn-info mr-1"
                                                                onClick={() => handleViewDetail(order)}
                                                            >
                                                                <i className="fas fa-eye mr-1"></i>Chi tiết
                                                            </button>
                                                            {order.status === 'Pending' && (
                                                                <button
                                                                    type="button"
                                                                    className="btn btn-sm btn-danger"
                                                                    onClick={() => requestCancel(order.id)}
                                                                >
                                                                    <i className="fas fa-times mr-1"></i>Hủy
                                                                </button>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>

                                    {renderPagination()}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {selectedOrder && (
                <>
                    <div className="modal fade show" style={{ display: 'block' }} tabIndex="-1">
                        <div className="modal-dialog modal-lg modal-dialog-scrollable">
                            <div className="modal-content">
                                <div className="modal-header">
                                    <h5 className="modal-title">Hóa đơn #{selectedOrder.id}</h5>
                                    <button type="button" className="close" onClick={() => setSelectedOrder(null)}>
                                        <span>&times;</span>
                                    </button>
                                </div>
                                <div className="modal-body">
                                    <div className="row mb-3">
                                        <div className="col-md-6">
                                            <strong>Ngày đặt:</strong> {formatDate(selectedOrder.orderDate)}
                                        </div>
                                        <div className="col-md-6">
                                            <strong>Trạng thái:</strong>{' '}
                                            <span className={`badge badge-${(STATUS_MAP[selectedOrder.status] || { color: 'secondary' }).color}`}>
                                                {(STATUS_MAP[selectedOrder.status] || { label: selectedOrder.status }).label}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="mb-3">
                                        <strong>Địa chỉ giao hàng:</strong> {selectedOrder.shippingAddress}
                                    </div>

                                    {detailLoading ? (
                                        <div className="text-center py-3">
                                            <div className="spinner-border spinner-border-sm text-primary"></div>
                                            <span className="ml-2">Đang tải chi tiết...</span>
                                        </div>
                                    ) : selectedDetails.length > 0 ? (
                                        <table className="table table-sm table-bordered">
                                            <thead className="thead-light">
                                                <tr>
                                                    <th>Sản phẩm</th>
                                                    <th className="text-center">Số lượng</th>
                                                    <th className="text-right">Đơn giá</th>
                                                    <th className="text-right">Thành tiền</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {selectedDetails.map((detail) => (
                                                    <tr key={detail.id}>
                                                        <td>{detail.product?.name || `Sản phẩm #${detail.productId}`}</td>
                                                        <td className="text-center">{detail.quantity}</td>
                                                        <td className="text-right">{formatCurrency(detail.unitPrice)}</td>
                                                        <td className="text-right">{formatCurrency(detail.quantity * detail.unitPrice)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                            <tfoot>
                                                <tr>
                                                    <td colSpan="3" className="text-right font-weight-bold">Tổng cộng:</td>
                                                    <td className="text-right font-weight-bold text-primary">
                                                        {formatCurrency(selectedOrder.totalAmount)}
                                                    </td>
                                                </tr>
                                            </tfoot>
                                        </table>
                                    ) : (
                                        <p className="text-muted">Không có chi tiết sản phẩm.</p>
                                    )}
                                </div>
                                <div className="modal-footer">
                                    {/* <button className="btn btn-primary" onClick={printInvoice} disabled={detailLoading}>
                                        <i className="fas fa-print mr-1"></i>In hóa đơn
                                    </button> */}
                                    <button className="btn btn-success" onClick={printInvoice}>
                                    <i className="fas fa-print"></i> In hóa đơn
                                </button>
                                    {selectedOrder.status === 'Pending' && (
                                        <button className="btn btn-danger" onClick={() => requestCancel(selectedOrder.id)}>
                                            <i className="fas fa-times mr-1"></i>Hủy đơn
                                        </button>
                                    )}
                                    <button className="btn btn-secondary" onClick={() => setSelectedOrder(null)}>
                                        Đóng
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="modal-backdrop fade show"></div>
                </>
            )}
            <ConfirmDialog
                open={cancelOrderId !== null}
                message="Bạn có chắc chắn hủy đơn này không"
                onConfirm={handleCancel}
                onCancel={() => setCancelOrderId(null)}
            />
        </div>
    );
};

export default MyOrders;
