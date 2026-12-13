import { useBiliStore, useModuleStore } from '@/stores'
import Cookie from '@/library/cookie'
import type { BiliCookies } from '@/types'
import BaseModule from '@/modules/BaseModule'
import ModuleCriticalError from '@/library/error/ModuleCriticalError'

class Cookies extends BaseModule {
  /**
   * 获取 Cookies
   *
   * bili_jct: 常作为参数 csrf 在请求中出现
   * LIVE_BUVID: 如果用户以前从来没看过直播，这个 cookie 可能不存在，会在某个 API 的响应中被设置
   * buvid3: 作为参数 buvid 在请求中出现，目前仅在主站 API 中使用
   */
  private async getCookies(): Promise<BiliCookies> {
    const names: (keyof BiliCookies)[] = ['bili_jct', 'buvid3']
    // LIVE_BUVID 仅观看直播任务（心跳）使用，未开启时不为它等待，
    // 否则从未看过直播的用户会因缺少该 cookie 超时，导致整个脚本停止
    if (useModuleStore().moduleConfig.DailyTasks.LiveTasks.medalTasks.watch.enabled) {
      names.push('LIVE_BUVID')
    }
    const cookies = await Cookie.getAsync(names, 12e3)
    // 未校验 LIVE_BUVID 时它可能不存在，用空串兜底，观看任务会因空 buvid 自行跳过
    return {
      bili_jct: cookies.bili_jct,
      buvid3: cookies.buvid3,
      LIVE_BUVID: cookies.LIVE_BUVID ?? '',
    }
  }

  public async run(): Promise<void> {
    try {
      useBiliStore().cookies = await this.getCookies()
    } catch (error: any) {
      throw new ModuleCriticalError(this.moduleName, error.message)
    }
  }
}

export default Cookies
