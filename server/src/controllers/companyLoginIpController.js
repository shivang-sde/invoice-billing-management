import db from "../config/db.js";
import { normalizeLoginIp } from "../utils/companyLoginIp.js";

const validId = (value) =>
  Number.isSafeInteger(Number(value)) && Number(value) > 0;

export const listCompanyLoginIps = async (req, res) => {
  try {
    const [ips] = await db.query(`
      SELECT i.id, i.company_id, c.name AS company_name,
             i.ip_address, i.status, i.created_at, i.updated_at,
             (SELECT GROUP_CONCAT(DISTINCT u.name ORDER BY u.name SEPARATOR ', ')
              FROM tbl_users u
              WHERE u.company_id = i.company_id AND u.role = 'company_admin') AS company_admin
      FROM tbl_company_login_ips i
      JOIN tbl_companies c ON c.id = i.company_id
      ORDER BY i.id DESC
    `);
    return res.json({ ips });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Failed to load login IPs", error: error.message });
  }
};

export const addCompanyLoginIp = async (req, res) => {
  try {
    const { company_id, ip_address } = req.body;
    const ip = normalizeLoginIp(ip_address);
    if (!validId(company_id) || !ip) {
      return res
        .status(400)
        .json({ message: "Valid company and IP address are required" });
    }
    const [companies] = await db.query(
      "SELECT id FROM tbl_companies WHERE id = ? LIMIT 1",
      [company_id],
    );
    if (!companies.length)
      return res.status(404).json({ message: "Company not found" });

    // An existing pending request becomes approved. A repeated active IP is idempotent.
    await db.query(
      `
      INSERT INTO tbl_company_login_ips (company_id, ip_address, status)
      VALUES (?, ?, 'active')
      ON DUPLICATE KEY UPDATE status = 'active'
    `,
      [company_id, ip],
    );
    return res
      .status(200)
      .json({
        message: "Login IP approved",
        company_id: Number(company_id),
        ip_address: ip,
      });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Failed to save login IP", error: error.message });
  }
};

export const updateCompanyLoginIp = async (req, res) => {
  try {
    const ip = normalizeLoginIp(req.body.ip_address);
    if (!validId(req.params.id) || !ip) {
      return res
        .status(400)
        .json({ message: "Valid record ID and IP address are required" });
    }
    const [result] = await db.query(
      "UPDATE tbl_company_login_ips SET ip_address = ?, status = 'active' WHERE id = ?",
      [ip, req.params.id],
    );
    if (!result.affectedRows)
      return res.status(404).json({ message: "Login IP not found" });
    return res.json({ message: "Login IP updated and approved" });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return res
        .status(409)
        .json({ message: "This IP is already registered for the company" });
    }
    return res
      .status(500)
      .json({ message: "Failed to update login IP", error: error.message });
  }
};

export const removeCompanyLoginIp = async (req, res) => {
  try {
    if (!validId(req.params.id))
      return res.status(400).json({ message: "Valid record ID is required" });
    const [result] = await db.query(
      "DELETE FROM tbl_company_login_ips WHERE id = ?",
      [req.params.id],
    );
    if (!result.affectedRows)
      return res.status(404).json({ message: "Login IP not found" });
    return res.json({ message: "Login IP removed" });
  } catch (error) {
    return res
      .status(500)
      .json({ message: "Failed to remove login IP", error: error.message });
  }
};
