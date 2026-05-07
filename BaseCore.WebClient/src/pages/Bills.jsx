import React, { useEffect, useState } from 'react';
import { billApi, userApi } from '../services/api';
import ConfirmDialog from '../components/ConfirmDialog';
import './Bills.css';

const STATUS_OPTIONS = [
    { value: 'Pending', label: 'Chờ xử lý', color: 'warning' },
    { value: 'Shipped', label: 'Đang vận chuyển', color: 'primary' },
    { value: 'Delivered', label: 'Đã giao', color: 'success' },
    { value: 'Cancelled', label: 'Hủy đơn', color: 'danger' },
];

const STATUS_MAP = STATUS_OPTIONS.reduce((map, status) => {
    map[status.value] = status;
    return map;
}, {});

const getNumber = (value) => {
    const number = Number(value);
    return Number.isFinite(number) ? number : 0;
};

const formatCurrency = (value) => `${getNumber(value).toLocaleString('vi-VN')} VND`;

const formatDate = (value) => new Date(value).toLocaleString('vi-VN');

const getDetailUnitPrice = (item) => item.unitPrice ?? item.price ?? item.product?.price ?? 0;

const getStatus = (status) => STATUS_MAP[status] || { label: status || 'Không rõ', color: 'secondary' };

const Bills = () => {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [status, setStatus] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(10);
    const [totalPages, setTotalPages] = useState(0);
    const [totalCount, setTotalCount] = useState(0);
    const [selectedBill, setSelectedBill] = useState(null);
    const [details, setDetails] = useState([]);
    const [statusUpdate, setStatusUpdate] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [cancelRequest, setCancelRequest] = useState(null);
    const [userNames, setUserNames] = useState({});

    useEffect(() => {
        loadBills();
    }, [page, status]);

    const loadBills = async () => {
        setLoading(true);
        try {
            const response = await billApi.getAll({
                status: status || undefined,
                page,
                pageSize,
            });
            const billsList = response.data.items || [];
            setItems(billsList);
            setTotalPages(response.data.totalPages || 0);
            setTotalCount(response.data.totalCount || 0);
            
            // Fetch user names for bills
            await loadUserNames(billsList);
        } catch (loadError) {
            setError(loadError.response?.data?.message || 'Không thể tải danh sách hóa đơn.');
        } finally {
            setLoading(false);
        }
    };

    const loadUserNames = async (billsList) => {
        const uniqueUserIds = [...new Set(billsList.map(bill => bill.userId))];
        const newUserNames = { ...userNames };
        
        // Fetch names only for users we don't already have
        const userIdsToFetch = uniqueUserIds.filter(userId => !newUserNames[userId]);
        
        for (const userId of userIdsToFetch) {
            try {
                const response = await userApi.getById(userId);
                const userName = response.data?.fullName || response.data?.username || userId;
                newUserNames[userId] = userName;
            } catch (error) {
                // If fetch fails, use the userId as fallback
                newUserNames[userId] = userId;
            }
        }
        
        setUserNames(newUserNames);
    };

    const openDetails = async (id) => {
        setError('');
        try {
            const response = await billApi.getById(id);
            setSelectedBill(response.data.bill);
            setDetails(response.data.details || []);
            setStatusUpdate(response.data.bill?.status || '');
        } catch (detailError) {
            setError(detailError.response?.data?.message || 'Không thể tải chi tiết hóa đơn.');
        }
    };

    const updateBillStatus = async (billId, nextStatus, confirmed = false) => {
        const currentStatus = billId === selectedBill?.id ? selectedBill?.status : items.find((item) => item.id === billId)?.status;
        if (nextStatus === 'Cancelled' && currentStatus !== 'Cancelled' && !confirmed) {
            setCancelRequest({ billId, nextStatus });
            return;
        }

        setError('');
        setSuccess('');
        try {
            await billApi.updateStatus(billId, { status: nextStatus });
            setSuccess(nextStatus === 'Cancelled' ? 'Đã hủy đơn thành công.' : 'Đã cập nhật trạng thái hóa đơn.');
            if (selectedBill?.id === billId) {
                await openDetails(billId);
            }
            await loadBills();
        } catch (updateError) {
            setError(updateError.response?.data?.message || 'Cập nhật trạng thái thất bại.');
        }
    };
    const printBill = () => {
    if (!selectedBill) return;

    const rows = details.map((item, index) => {
        const price = getDetailUnitPrice(item);
        const total = Number(item.quantity) * Number(price);

        return `
            <tr>
                <td>${index + 1}</td>
                <td>${item.product?.name || item.productId}</td>
                <td>${item.quantity}</td>
                <td>${formatCurrency(price)}</td>
                <td>${formatCurrency(total)}</td>
            </tr>
        `;
    }).join('');

    const printWindow = window.open('', '_blank', 'width=800,height=600');

    printWindow.document.write(`
        <html>
        <head>
            <title>Hóa đơn #${selectedBill.id}</title>
            <style>
                body { font-family: Arial; padding: 24px; }
                h2 { margin-bottom: 5px; }
                table { width: 100%; border-collapse: collapse; margin-top: 16px; }
                th, td { border: 1px solid #ccc; padding: 8px; }
                th { background: #eee; }
                .right { text-align: right; }
            </style>
        </head>
        <body>
            <h2>HÓA ĐƠN #${selectedBill.id}</h2>
            <p><strong>Ngày:</strong> ${formatDate(selectedBill.orderDate)}</p>
            <p><strong>Địa chỉ:</strong> ${selectedBill.shippingAddress}</p>

            <table>
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Sản phẩm</th>
                        <th>Số lượng</th>
                        <th>Đơn giá</th>
                        <th>Thành tiền</th>
                    </tr>
                </thead>
                <tbody>
                    ${rows}
                </tbody>
            </table>

            <h3 class="right">Tổng: ${formatCurrency(selectedBill.totalAmount)}</h3>

            <script>
                window.onload = function() {
                    window.print();
                }
            </script>
        </body>
        </html>
    `);

    printWindow.document.close();
};

    const confirmCancel = () => {
        if (!cancelRequest) return;
        const request = cancelRequest;
        setCancelRequest(null);
        updateBillStatus(request.billId, request.nextStatus, true);
    };

    return (
        <div className="content-wrapper bills-page">
            <div className="content-header">
                <div className="container-fluid">
                    <h1 className="m-0">Quản lý hóa đơn</h1>
                </div>
            </div>

            <section className="content">
                <div className="container-fluid">
                    {error && (
                        <div className="alert alert-danger alert-dismissible">
                            <button type="button" className="close" onClick={() => setError('')}>
                                <span>&times;</span>
                            </button>
                            {error}
                        </div>
                    )}
                    {success && (
                        <div className="alert alert-success alert-dismissible">
                            <button type="button" className="close" onClick={() => setSuccess('')}>
                                <span>&times;</span>
                            </button>
                            {success}
                        </div>
                    )}

                    <div className="card">
                        <div className="card-header d-flex justify-content-between align-items-center">
                            <div className="form-inline">
                                <label className="mr-2">Trạng thái</label>
                                <select
                                    className="form-control"
                                    value={status}
                                    onChange={(event) => {
                                        setStatus(event.target.value);
                                        setPage(1);
                                    }}
                                >
                                    <option value="">Tất cả</option>
                                    {STATUS_OPTIONS.map((option) => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div>Tổng: {totalCount}</div>
                        </div>
                        <div className="card-body">
                            {loading ? (
                                <div className="text-center py-5"><div className="spinner-border text-primary"></div></div>
                            ) : (
                                <>
                                    <table className="table table-bordered table-striped">
                                        <thead>
                                            <tr>
                                                <th>ID</th>
                                                <th>Người dùng</th>
                                                <th>Ngày tạo</th>
                                                <th>Tổng tiền</th>
                                                <th>Trạng thái</th>
                                                <th>Thao tác</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {items.length === 0 ? (
                                                <tr><td className="text-center" colSpan={6}>Không có hóa đơn</td></tr>
                                            ) : (
                                                items.map((item) => {
                                                    const itemStatus = getStatus(item.status);
                                                    const userName = userNames[item.userId] || item.userId;
                                                    return (
                                                        <tr key={item.id}>
                                                            <td>{item.id}</td>
                                                            <td>{userName}</td>
                                                            <td>{formatDate(item.orderDate)}</td>
                                                            <td>{formatCurrency(item.totalAmount)}</td>
                                                            <td>
                                                                <span className={`badge badge-${itemStatus.color}`}>
                                                                    {itemStatus.label}
                                                                </span>
                                                            </td>
                                                            <td>
                                                                <button className="btn btn-sm btn-info mr-1" onClick={() => openDetails(item.id)}>
                                                                    Chi tiết
                                                                </button>
                                                                {item.status !== 'Cancelled' && (
                                                                    <button className="btn btn-sm btn-danger" onClick={() => updateBillStatus(item.id, 'Cancelled')}>
                                                                        Hủy đơn
                                                                    </button>
                                                                )}
                                                            </td>
                                                        </tr>
                                                    );
                                                })
                                            )}
                                        </tbody>
                                    </table>

                                    <ul className="pagination mb-0">
                                        <li className={`page-item ${page === 1 ? 'disabled' : ''}`}>
                                            <button className="page-link" onClick={() => setPage(page - 1)}>Trước</button>
                                        </li>
                                        {Array.from({ length: totalPages }, (_, index) => index + 1).map((item) => (
                                            <li key={item} className={`page-item ${page === item ? 'active' : ''}`}>
                                                <button className="page-link" onClick={() => setPage(item)}>{item}</button>
                                            </li>
                                        ))}
                                        <li className={`page-item ${page === totalPages || totalPages === 0 ? 'disabled' : ''}`}>
                                            <button className="page-link" onClick={() => setPage(page + 1)}>Sau</button>
                                        </li>
                                    </ul>
                                </>
                            )}
                        </div>
                    </div>

                    {selectedBill && (
                        <div className="card">
                            <div className="card-header d-flex justify-content-between align-items-center">
                                <h3 className="card-title">Chi tiết hóa đơn #{selectedBill.id}</h3>
                                <div className="form-inline">
                                    <select
                                        className="form-control mr-2"
                                        value={statusUpdate}
                                        disabled={selectedBill.status === 'Cancelled'}
                                        onChange={(event) => setStatusUpdate(event.target.value)}
                                    >
                                        {STATUS_OPTIONS.map((option) => (
                                            <option key={option.value} value={option.value}>{option.label}</option>
                                        ))}
                                    </select>
                                    <button
                                        className="btn btn-primary mr-2"
                                        disabled={selectedBill.status === 'Cancelled'}
                                        onClick={() => updateBillStatus(selectedBill.id, statusUpdate)}
                                    >
                                        Cập nhật trạng thái
                                    </button>
                                    {selectedBill.status !== 'Cancelled' && (
                                        <button className="btn btn-danger" onClick={() => updateBillStatus(selectedBill.id, 'Cancelled')}>
                                            Hủy đơn
                                        </button>
                                    )}
                                   <button className="btn btn-info ml-2" onClick={printBill}>
                                    <i className="fas fa-print mr-1"></i>
                                    In hóa đơn
                                </button>
                                </div>
                            </div>
                            <div className="card-body">
                                <div className="mb-3">
                                    <strong>Địa chỉ giao hàng:</strong> {selectedBill.shippingAddress}
                                </div>
                                <table className="table table-bordered">
                                    <thead>
                                        <tr>
                                            <th>Sản phẩm</th>
                                            <th>Số lượng</th>
                                            <th>Đơn giá</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {details.length === 0 ? (
                                            <tr><td className="text-center" colSpan={3}>Không có chi tiết hóa đơn</td></tr>
                                        ) : (
                                            details.map((item) => (
                                                <tr key={item.id}>
                                                    <td>{item.product?.name || item.productId}</td>
                                                    <td>{item.quantity}</td>
                                                    <td>{formatCurrency(getDetailUnitPrice(item))}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </section>
            <ConfirmDialog
                open={cancelRequest !== null}
                message="Bạn có chắc chắn hủy đơn này không"
                onConfirm={confirmCancel}
                onCancel={() => setCancelRequest(null)}
            />
        </div>
    );
};

export default Bills;
