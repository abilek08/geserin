import * as reportRepo from "../repositories/report.repository.ts";

export async function getSummary(): Promise<reportRepo.SummaryReport> {
  return reportRepo.getSummaryReport();
}

export async function getDailyRevenue(daysCount: number = 7): Promise<reportRepo.DailyPoint[]> {
  return reportRepo.getDailyRevenueReport(daysCount);
}