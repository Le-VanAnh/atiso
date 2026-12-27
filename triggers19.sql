CREATE FUNCTION stock19() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' THEN
 IF new.sku='' THEN new.sku:='HA-'||new.id; END IF;
 INSERT INTO movements(product,delta,balance,reason) VALUES(new.id,new.stock,new.stock,'Tạo sản phẩm');
 ELSIF new.stock<>old.stock THEN
 IF new.stock<(SELECT coalesce(sum(remaining),0) FROM batches WHERE pid=new.id) THEN RAISE EXCEPTION 'Tồn dưới số lượng trong lô'; END IF;
 INSERT INTO movements(product,delta,balance,reason) SELECT new.id,new.stock-old.stock,new.stock,reason FROM context;
 END IF;
 RETURN new;
END $$;
CREATE TRIGGER stock19 BEFORE INSERT OR UPDATE OF stock ON products FOR EACH ROW EXECUTE FUNCTION stock19();
CREATE FUNCTION jobs19() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP='INSERT' OR new.worker<>old.worker THEN
 INSERT INTO notice17(recipient,body,actor) VALUES(new.worker,CASE WHEN TG_OP='INSERT' THEN 'Việc mới #' ELSE 'Được chuyển giao #' END||new.id,'Hệ thống');
 END IF;
 IF TG_OP='UPDATE' AND new.stage<>old.stage THEN
 DELETE FROM done17 WHERE job=new.id;
 INSERT INTO done17 SELECT new.id,new.worker,new.kind,left(dt19('now','7 hours'),7),CASE WHEN old.due='' THEN NULL ELSE (old.due>=replace(left(dt19('now','7 hours'),16),' ','T'))::int END WHERE new.stage IN ('Đã chốt','Đã đóng','Hoàn tất');
 END IF;
 RETURN new;
END $$;
CREATE TRIGGER jobs19 AFTER INSERT OR UPDATE ON work17 FOR EACH ROW EXECUTE FUNCTION jobs19();
CREATE FUNCTION boolsum19(bigint,boolean) RETURNS bigint LANGUAGE sql IMMUTABLE AS $$ SELECT coalesce($1,0)+coalesce($2::int,0) $$;
CREATE AGGREGATE sum(boolean)(SFUNC=boolsum19,STYPE=bigint);
