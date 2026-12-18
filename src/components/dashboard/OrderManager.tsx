import { useLanguage } from '../../context/LanguageContext';
import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import {
  ShoppingBag,
  Search,
  Filter,
  Eye,
  CheckCircle2,
  Clock,
  Truck,
  XCircle,
  MessageCircle,
  Printer,
  Calendar,
  User,
  Phone,
  MapPin,
  X,
  Loader2,
  Send,
  Download,
  FileCheck,
  Video,
  FileText,
  Mail,
  Copy,
  Check,
  CreditCard,
  Tag,
  ExternalLink,
} from 'lucide-react';
import { BusinessProfile, Order, OrderStatus } from '../../types';
import { getOrders, updateOrderStatus, updateOrder, subscribeToOrders, deleteOrder } from '../../services/firebaseService';
import { auth } from '../../config/firebase';
import { SwipeToDelete } from '../common/SwipeToDelete';
import { exportToCSV } from '../../utils/export';
import { isCreatorProfile } from '../../utils/profileHelper';
import { ShippingLabelModal } from './ShippingLabelModal';
import { SmartImage } from '../common/SmartImage';

interface OrderManagerProps {
  business: BusinessProfile;
}

export const OrderManager: React.FC<any> = ({ business }) => {
  const { t } = useLanguage();
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Selected Order for Details View
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [copiedInvoice, setCopiedInvoice] = useState(false);

  // 4x6 Shipping Label Modal
  const [shippingLabelOrder, setShippingLabelOrder] = useState<Order | null>(null);
  const [isShippingLabelOpen, setIsShippingLabelOpen] = useState(false);

  const handleOpenShippingLabel = (order: Order) => {
    setShippingLabelOrder(order);
    setIsShippingLabelOpen(true);
  };

  const handleCopyInvoice = (order: Order) => {
    try {
      const itemsText = order.items.map(i => `- ${i.name}${i.variantName ? ` (${i.variantName})` : ''} x${i.quantity}: ${business.currencySymbol}${i.price * i.quantity}`).join('\n');
      const invoiceText = `*INVOICE: ${business.name}*\n` +
        `Order #: ${order.orderNumber}\n` +
        `Date: ${new Date(order.createdAt).toLocaleString()}\n` +
        `Customer: ${order.customerName} (${order.customerPhone})\n` +
        (order.customerEmail ? `Email: ${order.customerEmail}\n` : '') +
        (order.customerAddress ? `Address: ${order.customerAddress}${order.customerCity ? `, ${order.customerCity}` : ''}${order.customerPincode ? ` - ${order.customerPincode}` : ''}\n` : '') +
        (order.tableNumber ? `Table: ${order.tableNumber}\n` : '') +
        `\n*ITEMS:*\n${itemsText}\n\n` +
        `Subtotal: ${business.currencySymbol}${order.subtotal}\n` +
        (order.deliveryFee ? `Delivery: ${business.currencySymbol}${order.deliveryFee}\n` : '') +
        (order.tax ? `Tax: ${business.currencySymbol}${order.tax}\n` : '') +
        (order.discount ? `Discount: -${business.currencySymbol}${order.discount}\n` : '') +
        `*TOTAL: ${business.currencySymbol}${order.total}*\n` +
        `Payment: ${order.paymentMethod?.toUpperCase() || 'COD'} (${order.paymentStatus?.toUpperCase() || 'PENDING'})\n` +
        (order.razorpayPaymentId ? `Transaction Ref: ${order.razorpayPaymentId}\n` : '') +
        (order.notes ? `Customer Notes: ${order.notes}\n` : '');

      navigator.clipboard.writeText(invoiceText);
      setCopiedInvoice(true);
      setTimeout(() => setCopiedInvoice(false), 2500);
    } catch (err) {
      console.error('Failed to copy invoice:', err);
    }
  };

  useEffect(() => {
    if (!business?.id || !auth?.currentUser) {
      setOrders([]);
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    const unsubscribe = subscribeToOrders(business.id, (realTimeOrders) => {
      setOrders(realTimeOrders);
      // Update selected order if it's currently open
      setSelectedOrder(prev => prev ? (realTimeOrders.find(o => o.id === prev.id) || prev) : null);
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, [business?.id]);

  const handleStatusChange = async (order: Order, newStatus: OrderStatus) => {
    setStatusError(null);
    // If attempting to confirm an online payment order, check if UTR exists or payment is already verified
    if (newStatus === 'confirmed' && order.paymentMethod === 'online') {
      const isAlreadyPaid = order.paymentStatus === 'paid' || Boolean(order.razorpayPaymentId);
      const hasUtr = isAlreadyPaid || Boolean(order.notes && (order.notes.toLowerCase().includes('utr') || order.notes.length >= 8));
      if (!hasUtr) {
        setStatusError('Cannot confirm this online order yet! A valid UPI UTR (Transaction Reference) must be verified first.');
        setTimeout(() => setStatusError(null), 5000);
        return;
      }
    }

    try {
      setIsUpdatingStatus(true);
      await updateOrderStatus(business.id, order.id, newStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, status: newStatus } : o))
      );
      if (selectedOrder && selectedOrder.id === order.id) {
        setSelectedOrder({ ...selectedOrder, status: newStatus });
      }
    } catch (err) {
      console.error('Error updating order status:', err);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handlePaymentStatusToggle = async (order: Order) => {
    const nextStatus = order.paymentStatus === 'paid' ? 'pending' : 'paid';
    try {
      setIsUpdatingStatus(true);
      await updateOrder(business.id, order.id, { paymentStatus: nextStatus });
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, paymentStatus: nextStatus } : o))
      );
      if (selectedOrder && selectedOrder.id === order.id) {
        setSelectedOrder({ ...selectedOrder, paymentStatus: nextStatus });
      }
    } catch (err) {
      console.error('Error toggling payment status:', err);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleSendWhatsAppUpdate = (order: Order) => {
    const phone = order.customerWhatsApp || order.customerPhone;
    if (!phone) return;
    const cleanPhone = phone.replace(/\D/g, '');
    const text = encodeURIComponent(
      `Hello ${order.customerName}!\n\n` +
      `Update regarding your order *${order.orderNumber}* with *${business.name}*:\n` +
      `Status: *${order.status.toUpperCase()}*\n` +
      `Total: ${business.currencySymbol}${order.total}\n\n` +
      `Thank you for supporting our business! Feel free to reply to this message if you have any questions.`
    );
    window.open(`https://wa.me/${cleanPhone}?text=${text}`, '_blank');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportCSV = () => {
    const dataToExport = filteredOrders.map(o => ({
      OrderNumber: o.orderNumber,
      Customer: o.customerName,
      Phone: o.customerPhone,
      Type: o.orderType,
      Status: o.status,
      Total: o.total,
      Payment: o.paymentMethod,
      CreatedAt: o.createdAt,
      Items: o.items.map(i => `${i.name} x${i.quantity}`).join('; ')
    }));
    exportToCSV(`PageBee_Orders_${business.slug}`, dataToExport);
  };

  const handleShareOrderToMerchant = (order: Order) => {
    const itemsList = order.items.map(i => `- ${i.name} x ${i.quantity} (${business.currencySymbol}${i.price * i.quantity})`).join('\n');
    const text = encodeURIComponent(
      `📦 *New Order Summary* (#${order.orderNumber})\n\n` +
      `👤 *Customer*: ${order.customerName}\n` +
      `📞 *Phone*: ${order.customerPhone}\n` +
      (order.customerAddress ? `📍 *Address*: ${order.customerAddress}\n` : '') +
      (order.tableNumber ? `🍽️ *Table*: ${order.tableNumber}\n` : '') +
      `\n*Items Ordered*:\n${itemsList}\n\n` +
      `💰 *Total Amount*: ${business.currencySymbol}${order.total}\n` +
      `⚡ *Status*: ${order.status.toUpperCase()}\n` +
      `💳 *Payment*: ${order.paymentMethod || 'COD'}`
    );
    window.open(`https://wa.me/?text=${text}`, '_blank');
  };

  const filteredOrders = orders.filter((order) => {
    const matchesQuery =
      order.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      order.customerPhone.includes(searchQuery);
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
    return matchesQuery && matchesStatus;
  });

  const isCreator = isCreatorProfile(business);

  const getStatusBadge = (order: Order) => {
    if (order.orderType === 'digital' && order.paymentStatus === 'paid') {
      return 'bg-emerald-50 text-emerald-800 border-emerald-200';
    }

    switch (order.status) {
      case 'pending':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'pending-verification':
        return 'bg-orange-50 text-orange-800 border-orange-200';
      case 'confirmed':
      case 'processing':
        return 'bg-blue-50 text-blue-800 border-blue-200';
      case 'ready':
      case 'shipped':
        return 'bg-purple-50 text-purple-800 border-purple-200';
      case 'delivered':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      case 'cancelled':
        return 'bg-red-50 text-red-700 border-red-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-[var(--t1)] font-heading">
            {isCreator ? 'Digital Sales & Bookings' : 'Customer Orders'}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--t2)] mt-0.5">
            {isCreator 
              ? 'Manage your digital product sales and consultation bookings.'
              : 'Manage incoming orders, update fulfilment status, and notify customers via WhatsApp.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-3 py-2 bg-[var(--card)] hover:bg-[var(--bg)] text-[var(--t1)] border border-[var(--border)] font-bold text-xs rounded-[var(--r8)] transition flex items-center gap-1.5 shadow-[var(--shadow-xs)] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[var(--t2)]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3 bg-[var(--card)] p-3 rounded-[var(--r12)] border border-[var(--border)] shadow-[var(--shadow-xs)]">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--t3)]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by order #, customer name, phone..."
            className="w-full pl-10 pr-4 py-2 text-xs border border-[var(--border)] rounded-[var(--r8)] focus:outline-[var(--g400)] bg-[var(--bg)] text-[var(--t1)]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 text-xs border border-[var(--border)] rounded-[var(--r8)] focus:outline-[var(--g400)] bg-[var(--card)] text-[var(--t1)] font-medium"
          >
            <option value="all">All Statuses ({orders.length})</option>
            <option value="pending">{t("orders.pending")}</option>
            <option value="confirmed">Confirmed</option>
            <option value="processing">Processing / Kitchen</option>
            <option value="ready">Ready / Shipped</option>
            <option value="delivered">Delivered / Completed</option>
            <option value="cancelled">{t("orders.cancelled")}</option>
          </select>
        </div>
      </div>

      {/* Orders Table / List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 bg-[var(--card)] rounded-[var(--r16)] border border-[var(--border)] animate-pulse" />
          ))}
        </div>
      ) : filteredOrders.length > 0 ? (
        <div className="bg-[var(--card)] rounded-[var(--r16)] border border-[var(--border)] shadow-[var(--shadow-xs)] divide-y divide-[var(--border)] overflow-hidden">
          {filteredOrders.map((order, index) => (
            <motion.div
              key={order.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: Math.min(index * 0.04, 0.35) }}
            >
              <SwipeToDelete onDelete={() => deleteOrder(business.id, order.id)} deleteLabel="Remove">
                <div
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--bg)] transition bg-[var(--card)]"
                >
                {/* Order Info & Customer */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-heading font-extrabold text-sm text-[var(--t1)]">
                      {order.orderNumber}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-[var(--r8)] text-[10px] font-bold uppercase tracking-wider border ${getStatusBadge(
                        order
                      )}`}
                    >
                      {order.status}
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--t2)] bg-[var(--bg)] border border-[var(--border)] px-2 py-0.5 rounded-[var(--r4)]">
                      {order.orderType === 'digital'
                        ? 'Digital Download'
                        : order.orderType === 'consultation'
                        ? 'Consultation Slot'
                        : order.orderType === 'delivery'
                        ? 'Home Delivery'
                        : order.orderType === 'dine_in'
                        ? `Dine-In ${order.tableNumber ? `(Table ${order.tableNumber})` : ''}`
                        : 'Takeaway / Pickup'}
                    </span>
                  </div>

                  <div className="text-xs text-[var(--t2)] flex items-center gap-2 flex-wrap pt-0.5">
                    <span className="font-bold text-[var(--t1)]">{order.customerName}</span>
                    <span>•</span>
                    <span>{order.customerPhone}</span>
                    <span>•</span>
                    <span className="text-[var(--t3)]">
                      {new Date(order.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <div className="text-[11px] text-[var(--t3)] line-clamp-1">
                    Items: {order.items.map((i) => `${i.name} x${i.quantity}`).join(', ')}
                  </div>
                </div>

                {/* Total & Action Buttons */}
                <div className="flex items-center justify-between sm:justify-end gap-3 pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--border)]">
                  <div className="text-left sm:text-right">
                    <div className="font-extrabold text-base text-[var(--t1)]">
                      {business.currencySymbol}{order.total}
                    </div>
                  <div className="text-[10px] text-[var(--t3)]">
                    {order.paymentMethod === 'cod'
                      ? 'Cash On Delivery'
                      : order.paymentMethod === 'upi_on_delivery'
                      ? 'UPI On Delivery'
                      : order.paymentMethod === 'online' || order.isPaid
                      ? 'Paid Online'
                      : 'Pending Payment'}
                  </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {order.orderType === 'delivery' && (
                      <button
                        type="button"
                        onClick={() => handleOpenShippingLabel(order)}
                        className="px-2.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-[var(--r8)] transition flex items-center gap-1 cursor-pointer border border-slate-200"
                        title="Print 4x6 Courier Shipping Label"
                      >
                        <Truck className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="hidden sm:inline">Label</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleSendWhatsAppUpdate(order)}
                      className="p-2 text-[var(--g600)] hover:bg-[var(--g100)] border border-[var(--g200)] rounded-[var(--r8)] transition cursor-pointer"
                      title="Send WhatsApp Update"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedOrder(order)}
                      className="px-3 py-2 bg-[var(--g900)] hover:bg-[var(--g800)] text-white text-xs font-bold rounded-[var(--r8)] transition flex items-center gap-1 cursor-pointer shadow-[var(--shadow-xs)]"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Details</span>
                    </button>
                  </div>
                </div>
              </div>
            </SwipeToDelete>
          </motion.div>
        ))}
        </div>
      ) : (
        <div className="p-12 text-center bg-[var(--card)] rounded-[var(--r16)] border border-dashed border-[var(--border)] space-y-3">
          <div className="w-12 h-12 rounded-[var(--r12)] bg-[var(--g100)] text-[var(--g600)] flex items-center justify-center mx-auto">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-[var(--t1)] font-heading">No Orders Found</h3>
          <p className="text-xs text-[var(--t2)] max-w-sm mx-auto">
            When customers place orders on your public storefront, they will show up here instantly with full details.
          </p>
        </div>
      )}

      {/* ORDER DETAILS MODAL */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150 print:p-0 print:static print:bg-white">
          <style>{`
            @media print {
              body * {
                visibility: hidden;
              }
              .printable-order-modal, .printable-order-modal * {
                visibility: visible;
              }
              .printable-order-modal {
                position: absolute;
                left: 0;
                top: 0;
                width: 100%;
                max-width: 100% !important;
                border: none !important;
                box-shadow: none !important;
                padding: 0 !important;
                margin: 0 !important;
              }
              .print-hide {
                display: none !important;
              }
            }
          `}</style>
          <div className="relative w-full max-w-xl max-h-[92vh] bg-[var(--card)] rounded-[var(--r16)] shadow-[var(--shadow-xl)] border border-[var(--border)] flex flex-col overflow-hidden printable-order-modal print:max-h-none print:overflow-visible">
            {/* Header */}
            <div className="p-3.5 sm:p-5 border-b border-[var(--border)] flex items-center justify-between shrink-0">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-bold text-[var(--t1)] font-heading">
                    Order {selectedOrder.orderNumber}
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-[var(--r8)] text-[10px] font-bold uppercase tracking-wider border ${getStatusBadge(
                      selectedOrder
                    )}`}
                  >
                    {selectedOrder.status}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--t3)]">
                  Placed on {new Date(selectedOrder.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 text-[var(--t3)] hover:text-[var(--t1)] rounded-[var(--r8)] print-hide cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-3.5 sm:p-6 overflow-y-auto space-y-4 sm:space-y-5 flex-1">
              {/* Store & Receipt Title for Print */}
              <div className="hidden print:block text-center border-b pb-4 mb-2">
                <h2 className="text-lg font-extrabold text-[var(--t1)] font-heading">{business.name}</h2>
                {business.tagline && <p className="text-xs text-[var(--t2)]">{business.tagline}</p>}
                <p className="text-[11px] text-[var(--t3)]">Phone: {business.phone} {business.address ? `• ${business.address}` : ''}</p>
                <div className="mt-2 text-xs font-bold uppercase tracking-widest text-[var(--t2)]">Official Order Invoice</div>
              </div>

              {/* Status Update Control */}
              {!isCreator && selectedOrder.orderType !== 'digital' && (
                <div className="p-4 bg-[var(--bg)] rounded-[var(--r12)] border border-[var(--border)] space-y-2 print-hide">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-[var(--t1)] uppercase tracking-wider font-heading">
                      Update Fulfilment Status
                    </label>
                  </div>
                  {statusError && (
                    <div className="p-2.5 rounded-[var(--r8)] bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold animate-in fade-in">
                      {statusError}
                    </div>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
                    {(['pending', 'pending-verification', 'confirmed', 'processing', 'ready', 'delivered', 'cancelled'] as OrderStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={isUpdatingStatus}
                          onClick={() => handleStatusChange(selectedOrder, st)}
                          className={`py-1.5 px-2 rounded-[var(--r8)] text-[11px] font-bold capitalize transition cursor-pointer text-center truncate ${
                            selectedOrder.status === st
                              ? 'bg-[var(--g600)] text-white shadow-[var(--shadow-xs)]'
                              : 'bg-[var(--card)] text-[var(--t2)] hover:bg-[var(--bg)] border border-[var(--border)]'
                          }`}
                        >
                          {st.replace('-', ' ')}
                        </button>
                      )
                    )}
                  </div>
                </div>
              )}

              {/* Customer & Order Metadata Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {/* Customer Information Card */}
                <div className="p-3.5 rounded-[var(--r12)] border border-[var(--border)] bg-[var(--bg)] space-y-2">
                  <span className="font-bold uppercase text-[10px] tracking-wider block text-[var(--t3)]">
                    Customer Information
                  </span>
                  <div className="font-bold text-[var(--t1)] flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-[var(--t3)]" />
                    <span>{selectedOrder.customerName}</span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[var(--t2)] flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[var(--t3)]" />
                      <span>{selectedOrder.customerPhone}</span>
                    </div>
                    <div className="flex items-center gap-1 print-hide">
                      <a
                        href={`tel:${selectedOrder.customerPhone}`}
                        className="p-1 text-emerald-600 hover:bg-emerald-50 rounded transition"
                        title="Call Customer"
                      >
                        <Phone className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => handleSendWhatsAppUpdate(selectedOrder)}
                        className="p-1 text-emerald-600 hover:bg-emerald-50 rounded transition cursor-pointer"
                        title="Message on WhatsApp"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {selectedOrder.customerEmail && (
                    <div className="text-[var(--t2)] flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-[var(--t3)] shrink-0" />
                      <a href={`mailto:${selectedOrder.customerEmail}`} className="hover:underline truncate">
                        {selectedOrder.customerEmail}
                      </a>
                    </div>
                  )}

                  {selectedOrder.customerAddress && (
                    <div className="text-[var(--t2)] text-[11px] leading-relaxed flex items-start gap-1 pt-1 border-t border-[var(--border)]">
                      <MapPin className="w-3.5 h-3.5 text-[var(--t3)] shrink-0 mt-0.5" />
                      <span>
                        {selectedOrder.customerAddress}
                        {selectedOrder.customerCity ? `, ${selectedOrder.customerCity}` : ''}
                        {selectedOrder.customerState ? `, ${selectedOrder.customerState}` : ''}
                        {selectedOrder.customerPincode ? ` - ${selectedOrder.customerPincode}` : ''}
                        {selectedOrder.customerCountry && selectedOrder.customerCountry !== 'India' ? `, ${selectedOrder.customerCountry}` : ''}
                      </span>
                    </div>
                  )}

                  {selectedOrder.notes && (
                    <div className="pt-1.5 border-t border-[var(--border)] text-[11px] text-amber-800 bg-amber-50/70 p-2 rounded-[var(--r8)] border border-amber-200">
                      <span className="font-bold block">Customer Note:</span>
                      {selectedOrder.notes}
                    </div>
                  )}
                </div>

                {/* Fulfilment & Payment Information Card */}
                <div className="p-3.5 rounded-[var(--r12)] border border-[var(--border)] bg-[var(--bg)] space-y-2">
                  <span className="font-bold uppercase text-[10px] tracking-wider block text-[var(--t3)]">
                    Fulfilment & Payment
                  </span>
                  
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--t3)]">Order Channel:</span>
                    <span className="font-bold text-[var(--t1)] capitalize">
                      {selectedOrder.orderType.replace('_', ' ')}
                    </span>
                  </div>

                  {selectedOrder.tableNumber && (
                    <div className="flex items-center justify-between">
                      <span className="text-[var(--t3)]">Dine-in Table:</span>
                      <span className="text-emerald-700 font-extrabold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        Table {selectedOrder.tableNumber}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-between">
                    <span className="text-[var(--t3)]">Payment Method:</span>
                    <span className="font-semibold text-[var(--t1)] uppercase">
                      {selectedOrder.paymentMethod?.replace(/_/g, ' ') || 'COD'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-[var(--t3)]">Payment Status:</span>
                    <button
                      type="button"
                      onClick={() => handlePaymentStatusToggle(selectedOrder)}
                      disabled={isUpdatingStatus}
                      title="Click to toggle payment verification status"
                      className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider cursor-pointer transition flex items-center gap-1 ${
                        selectedOrder.paymentStatus === 'paid'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-200'
                          : selectedOrder.paymentStatus === 'failed'
                          ? 'bg-rose-100 text-rose-800 border border-rose-300'
                          : 'bg-amber-100 text-amber-800 border border-amber-300 hover:bg-amber-200'
                      }`}
                    >
                      <span>{selectedOrder.paymentStatus === 'paid' ? '✓ Paid' : (selectedOrder.paymentStatus || 'Pending')}</span>
                      <span className="text-[9px] opacity-75">(Toggle)</span>
                    </button>
                  </div>

                  {selectedOrder.razorpayPaymentId && (
                    <div className="pt-1 border-t border-[var(--border)] text-[10px] text-[var(--t3)]">
                      <span className="font-semibold block text-[var(--t2)]">Transaction Ref:</span>
                      <span className="font-mono text-[var(--t1)]">{selectedOrder.razorpayPaymentId}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Digital Product Delivery Card (if applicable) */}
              {(selectedOrder.orderType === 'digital' || selectedOrder.digitalAccessUrl) && (
                <div className="p-3.5 rounded-[var(--r12)] border border-purple-200 bg-purple-50/60 text-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-purple-900">
                      <Download className="w-4 h-4 text-purple-600" />
                      <span>Digital Product Fulfillment</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-200 text-purple-900 uppercase">
                      {selectedOrder.downloadStatus === 'completed' ? 'Delivered' : 'Ready for Access'}
                    </span>
                  </div>
                  {selectedOrder.digitalAccessUrl && (
                    <div className="flex items-center gap-2 pt-1">
                      <a
                        href={selectedOrder.digitalAccessUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 bg-purple-700 hover:bg-purple-800 text-white font-bold text-xs rounded-[var(--r8)] transition flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Digital File</span>
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Items Breakdown */}
              <div>
                <h4 className="text-xs font-bold text-[var(--t1)] uppercase tracking-wider mb-2 font-heading">
                  Order Items ({selectedOrder.items.length})
                </h4>
                <div className="border border-[var(--border)] rounded-[var(--r12)] overflow-hidden divide-y divide-[var(--border)]">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={idx} className="p-3 flex items-center justify-between text-xs bg-[var(--card)] gap-3">
                      <div className="flex items-center gap-3">
                        {item.image && (
                          <SmartImage
                            src={item.image}
                            alt={item.name}
                            thumbnail
                            fallbackType="product"
                            className="w-10 h-10 rounded-[var(--r8)] object-cover border border-[var(--border)] shrink-0"
                          />
                        )}
                        <div>
                          <div className="font-bold text-[var(--t1)]">{item.name}</div>
                          {item.variantName && (
                            <div className="text-[11px] text-[var(--g700)] font-medium">Variant: {item.variantName}</div>
                          )}
                          {item.addons && item.addons.length > 0 && (
                            <div className="text-[11px] text-[var(--t2)]">
                              Add-ons: {item.addons.map((a) => `${a.name} (+${business.currencySymbol}${a.price})`).join(', ')}
                            </div>
                          )}
                          <div className="text-[var(--t3)] text-[11px]">
                            {business.currencySymbol}{item.price} x {item.quantity}
                          </div>
                        </div>
                      </div>

                      <div className="font-bold text-[var(--t1)] shrink-0">
                        {business.currencySymbol}{item.price * item.quantity}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Summary Calculations */}
              <div className="p-4 bg-[var(--bg)] rounded-[var(--r12)] border border-[var(--border)] space-y-1.5 text-xs">
                <div className="flex justify-between text-[var(--t2)]">
                  <span>Subtotal</span>
                  <span>{business.currencySymbol}{selectedOrder.subtotal}</span>
                </div>
                {selectedOrder.deliveryFee > 0 && (
                  <div className="flex justify-between text-[var(--t2)]">
                    <span>Delivery Charge</span>
                    <span>{business.currencySymbol}{selectedOrder.deliveryFee}</span>
                  </div>
                )}
                {selectedOrder.tax > 0 && (
                  <div className="flex justify-between text-[var(--t2)]">
                    <span>Tax / GST</span>
                    <span>{business.currencySymbol}{selectedOrder.tax}</span>
                  </div>
                )}
                {selectedOrder.discount > 0 && (
                  <div className="flex justify-between text-[var(--g600)] font-semibold">
                    <span>Discount</span>
                    <span>-{business.currencySymbol}{selectedOrder.discount}</span>
                  </div>
                )}
                <div className="flex justify-between font-extrabold text-sm text-[var(--t1)] pt-2 border-t border-[var(--border)]">
                  <span>Grand Total</span>
                  <span>{business.currencySymbol}{selectedOrder.total}</span>
                </div>
              </div>

              {/* Print Receipt Footer Notes */}
              <div className="hidden print:block text-center text-[10px] text-[var(--t3)] pt-4 border-t">
                Thank you for shopping with {business.name}! For queries, contact {business.phone}.
              </div>
            </div>

            {/* Footer actions */}
            <div className="p-4 border-t border-[var(--border)] flex items-center justify-between shrink-0 bg-[var(--bg)] flex-wrap gap-2 print-hide">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3.5 py-2 bg-[var(--card)] hover:bg-[var(--bg)] text-[var(--t1)] border border-[var(--border)] font-bold text-xs rounded-[var(--r8)] transition flex items-center gap-1.5 cursor-pointer shadow-[var(--shadow-xs)]"
                  title="Print official order receipt invoice"
                >
                  <Printer className="w-4 h-4 text-[var(--t2)]" />
                  <span>Print Receipt</span>
                </button>

                {selectedOrder.orderType !== 'digital' && (
                  <button
                    type="button"
                    onClick={() => handleOpenShippingLabel(selectedOrder)}
                    className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-[var(--r8)] transition flex items-center gap-1.5 cursor-pointer shadow-xs"
                    title="Print 4x6 Courier Shipping Label"
                  >
                    <Truck className="w-4 h-4 text-emerald-400" />
                    <span>Print Shipping Label (4×6)</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => handleCopyInvoice(selectedOrder)}
                  className="px-3 py-2 bg-[var(--card)] hover:bg-[var(--bg)] text-[var(--t1)] border border-[var(--border)] font-bold text-xs rounded-[var(--r8)] transition flex items-center gap-1.5 cursor-pointer"
                  title="Copy formatted invoice text to clipboard"
                >
                  {copiedInvoice ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-600" />
                      <span className="text-emerald-700">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-[var(--t2)]" />
                      <span>Copy Invoice</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleShareOrderToMerchant(selectedOrder)}
                  className="px-3 py-2 bg-[var(--g100)] hover:bg-[var(--g200)] text-[var(--g800)] border border-[var(--g200)] font-bold text-xs rounded-[var(--r8)] transition flex items-center gap-1.5 cursor-pointer"
                  title="Share order summary to WhatsApp"
                >
                  <Send className="w-4 h-4 text-[var(--g600)]" />
                  <span>Share Order</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSendWhatsAppUpdate(selectedOrder)}
                  className="px-4 py-2 bg-[var(--g600)] hover:bg-[var(--g700)] text-white font-bold text-xs rounded-[var(--r8)] shadow-[var(--shadow-xs)] transition flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Customer</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4x6 Shipping Label Modal */}
      <ShippingLabelModal
        isOpen={isShippingLabelOpen}
        onClose={() => {
          setIsShippingLabelOpen(false);
          setShippingLabelOrder(null);
        }}
        order={shippingLabelOrder}
        business={business}
        onUpdateStatusToShipped={async (orderId) => {
          if (shippingLabelOrder) {
            await handleStatusChange(shippingLabelOrder, 'shipped');
          }
        }}
      />
    </div>
  );
};

export default OrderManager;
