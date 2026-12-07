-- Lý do giao dịch ngân hàng không khớp (sai số tiền, không có mã…), hiện ở danh sách giao dịch chưa khớp.
ALTER TABLE bank_txns ADD COLUMN note TEXT;
