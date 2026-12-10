const { Pool } = require('pg');
const pool = new Pool({
  connectionString: 'postgresql://postgres.eseuvwggoopvyttwyqoq:ourtracker@3725@aws-0-ap-southeast-2.pooler.supabase.com:6543/postgres',
  ssl: { rejectUnauthorized: false },
});

async function run() {
  const userBal = await pool.query(`SELECT * FROM public.user_balances WHERE LOWER(user_id) = 'shrikesh'`);
  console.log('SHRIKESH USER_BALANCES:', userBal.rows);

  const offices = await pool.query(`SELECT id, company_name, monthly_salary, paid_leaves_days, per_leave_cut, TO_CHAR(joining_date, 'YYYY-MM-DD') as joining_date, TO_CHAR(end_date, 'YYYY-MM-DD') as end_date FROM public.office`);
  console.log('OFFICES:', offices.rows);

  const salPay = await pool.query(`SELECT *, TO_CHAR(payment_date, 'YYYY-MM-DD') as pdate FROM public.salary_payments WHERE LOWER(user_id) = 'shrikesh'`);
  console.log('SHRIKESH SALARY PAYMENTS:', salPay.rows);

  const fam = await pool.query(`SELECT transaction_type, payment_mode, COALESCE(SUM(amount), 0) as total FROM public.family_money WHERE LOWER(user_id) = 'shrikesh' GROUP BY transaction_type, payment_mode`);
  console.log('SHRIKESH FAMILY:', fam.rows);

  const kharcha = await pool.query(`SELECT payment_mode, COALESCE(SUM(amount), 0) as total FROM public.daily_kharcha WHERE LOWER(user_id) = 'shrikesh' GROUP BY payment_mode`);
  console.log('SHRIKESH KHARCHA:', kharcha.rows);

  const client = await pool.query(`SELECT payment_mode, COALESCE(SUM(amount), 0) as total FROM public.client_earnings WHERE LOWER(user_id) = 'shrikesh' GROUP BY payment_mode`);
  console.log('SHRIKESH CLIENT EARNINGS:', client.rows);

  const officeStatus = await pool.query(`SELECT office_id, TO_CHAR(status_date, 'YYYY-MM-DD') as status_date, status FROM public.office_daily_status ORDER BY status_date ASC`);
  console.log('OFFICE DAILY STATUS:', officeStatus.rows);

  await pool.end();
}
run().catch(e => { console.error(e); process.exit(1); });
