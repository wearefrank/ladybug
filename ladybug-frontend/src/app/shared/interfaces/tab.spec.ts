import { DetachedRouteHandle } from '@angular/router';
import { KEY_DEBUG, KEY_REPORT, Tab } from './tab';

describe('Tab', () => {
  let tab: Tab;
  let destroySpy: jasmine.Spy;
  let handle: DetachedRouteHandle;

  beforeEach(() => {
    tab = new Tab(KEY_REPORT, 'report/someStorage/42', 'Some report', KEY_DEBUG);
    destroySpy = jasmine.createSpy('destroy');
    // Mimics the router-internal shape of a DetachedRouteHandle.
    handle = { componentRef: { destroy: destroySpy } } as DetachedRouteHandle;
  });

  it('When handle is stored then it is kept and not destroyed', () => {
    tab.storeHandle(handle);
    expect(tab.handle).toBe(handle);
    expect(destroySpy).not.toHaveBeenCalled();
  });

  it('When null is stored then handle is forgotten and not destroyed', () => {
    tab.storeHandle(handle);
    tab.storeHandle(null);
    expect(tab.handle).toBeUndefined();
    expect(destroySpy).not.toHaveBeenCalled();
  });

  it('When same handle is stored again then it is not destroyed', () => {
    tab.storeHandle(handle);
    tab.storeHandle(handle);
    expect(tab.handle).toBe(handle);
    expect(destroySpy).not.toHaveBeenCalled();
  });

  it('When handle is replaced by another handle then old handle is destroyed', () => {
    const otherDestroySpy = jasmine.createSpy('otherDestroy');
    const otherHandle = { componentRef: { destroy: otherDestroySpy } } as DetachedRouteHandle;
    tab.storeHandle(handle);
    tab.storeHandle(otherHandle);
    expect(tab.handle).toBe(otherHandle);
    expect(destroySpy).toHaveBeenCalledTimes(1);
    expect(otherDestroySpy).not.toHaveBeenCalled();
  });

  it('When key changes then handle is destroyed', () => {
    tab.storeHandle(handle);
    tab.changeKey('report/someStorage/43');
    expect(tab.key).toEqual('report/someStorage/43');
    expect(tab.handle).toBeUndefined();
    expect(destroySpy).toHaveBeenCalledTimes(1);
  });

  it('When key is set to same value then handle is kept', () => {
    tab.storeHandle(handle);
    tab.changeKey('report/someStorage/42');
    expect(tab.handle).toBe(handle);
    expect(destroySpy).not.toHaveBeenCalled();
  });

  it('When tab with handle is closed then handle is destroyed', () => {
    tab.storeHandle(handle);
    tab.close();
    expect(tab.handle).toBeUndefined();
    expect(destroySpy).toHaveBeenCalledTimes(1);
  });

  it('When tab without handle is closed then nothing happens', () => {
    expect(() => tab.close()).not.toThrow();
    expect(tab.handle).toBeUndefined();
  });
});
