-- 1 lần ghi cược = 1 dòng, nhiều con: lines = JSON {con: tiền}, amount = tổng (mã loto tính theo tổng). Cột animal giữ cho dòng cũ.
ALTER TABLE bet_logs ADD COLUMN lines TEXT NOT NULL DEFAULT '{}';
UPDATE bet_logs SET lines = json_object(CAST(animal AS TEXT), amount) WHERE animal > 0;
