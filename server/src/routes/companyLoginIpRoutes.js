import express from "express";
import authMiddleware, {
  authorizeRoles,
} from "../middlewares/authMiddleware.js";
import {
  listCompanyLoginIps,
  addCompanyLoginIp,
  updateCompanyLoginIp,
  removeCompanyLoginIp,
} from "../controllers/companyLoginIpController.js";

const router = express.Router();
router.use(authMiddleware, authorizeRoles("superadmin"));
router.get("/", listCompanyLoginIps);
router.post("/", addCompanyLoginIp);
router.put("/:id", updateCompanyLoginIp);
router.delete("/:id", removeCompanyLoginIp);
export default router;
