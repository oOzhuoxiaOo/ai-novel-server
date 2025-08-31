export class ResponseUtil {
  /**
   * 成功响应
   * @param data 响应数据
   * @param msg 成功消息
   * @returns 标准响应格式
   */
  static success<T>(data: T, msg: string = 'success') {
    return {
      code: '0',
      data,
      msg,
    };
  }

  /**
   * 失败响应
   * @param msg 错误消息
   * @param code 错误代码，默认为'1'
   * @param data 错误数据
   * @returns 标准响应格式
   */
  static error(msg: string, code: string = '1', data: unknown = null) {
    return {
      code,
      data,
      msg,
    };
  }

  /**
   * 分页响应
   * @param data 分页数据
   * @param total 总数
   * @param page 当前页
   * @param limit 每页数量
   * @param msg 成功消息
   * @returns 标准分页响应格式
   */
  static page<T>(
    data: T[],
    total: number,
    page: number,
    limit: number,
    msg: string = 'success',
  ) {
    return {
      code: '0',
      data: {
        data,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      msg,
    };
  }
}
