import { Controller, Get, Post, Body, Query, UseGuards } from "@nestjs/common"
import { LoggerService } from "./logs.service"

interface ClearLogsDto {
  olderThanDays: number
}

interface ExportLogsDto {
  format: "json" | "csv"
  limit?: number
}

@Controller("api/logs") // Changed from "logs" to "api/logs"
export class LogsController {
  constructor(private readonly loggerService: LoggerService) {}

  @Get()
  async getLogs(
    @Query("limit") limit?: string,
    @Query("level") level?: string,
    @Query("context") context?: string,
    @Query("search") search?: string,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
  ) {
    try {
      const logs = await this.loggerService.getLogs(
        limit ? Number.parseInt(limit) : 100,
        level,
        context,
        search,
        startDate ? new Date(startDate) : undefined,
        endDate ? new Date(endDate) : undefined,
      )
      return {
        success: true,
        data: logs,
        count: logs.length,
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
      }
    }
  }

  @Get("stats")
  async getLogStats() {
    try {
      const stats = await this.loggerService.getLogStats()
      return {
        success: true,
        data: stats, // Changed from 'stats' to 'data' to match frontend expectation
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
      }
    }
  }

  @Get("contexts")
  async getContexts() {
    try {
      const contexts = await this.loggerService.getContexts()
      return {
        success: true,
        data: contexts,
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
        data: [], // Return empty array on error
      }
    }
  }

  @Get("search")
  async searchLogs(
    @Query("limit") limit?: string,
    @Query("level") level?: string,
    @Query("context") context?: string,
    @Query("message") message?: string,
    @Query("startDate") startDate?: string,
    @Query("endDate") endDate?: string,
  ) {
    try {
      const logs = await this.loggerService.searchLogs({
        limit: limit ? Number.parseInt(limit) : 100,
        level,
        context,
        message,
        startDate: startDate ? new Date(startDate) : undefined,
        endDate: endDate ? new Date(endDate) : undefined,
      })
      return {
        success: true,
        data: logs,
        count: logs.length,
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
      }
    }
  }

  @Post("clear")
  async clearOldLogs(@Body() body: ClearLogsDto) {
    try {
      const deleted = await this.loggerService.clearOldLogs(body.olderThanDays)
      return {
        success: true,
        message: `Deleted ${deleted.count} logs older than ${body.olderThanDays} days`,
        count: deleted.count,
      }
    } catch (error) {
      return {
        success: false,
        error: error.message,
      }
    }
  }

  @Post("export")
  async exportLogs(@Body() body: ExportLogsDto) {
    try {
      const logs = await this.loggerService.getLogs(body.limit || 1000)
      if (body.format === "csv") {
        const csv = this.convertToCSV(logs)
        return { success: true, data: csv, format: "csv" }
      }
      return { success: true, data: logs, format: "json" }
    } catch (error) {
      return {
        success: false,
        error: error.message,
      }
    }
  }

  private convertToCSV(logs: any[]): string {
    const headers = ["timestamp", "level", "context", "message", "metadata"]
    const rows = logs.map((log) => [
      log.timestamp,
      log.level,
      log.context,
      log.message,
      log.metadata ? JSON.stringify(log.metadata) : "",
    ])
    const csvContent = [headers, ...rows]
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n")
    return csvContent
  }
}