window.__ModuleLoader__.load({
  id: '@kadaliao/dsh-finance',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const { useEffect, useRef, useState } = React;

    const VERSION = '0.2.4';
    const NS = 'finance';
    const PANEL_ID = 'finance';
    const ROUTE = '/__dsh_finance';
    const TOOL_NAMES = ['finance_search', 'finance_quote', 'finance_history', 'finance_financials', 'finance_company', 'finance_filings', 'finance_document', 'finance_market', 'finance_macro', 'finance_account', 'finance_watchlist'];
    const RESULT_KIND = 'finance-result';
    let About = null;
    // Harness's locale service, once apply() has it: it knows the language the UI shows.
    let localeRef = null;

    const C = {
      base: 'var(--dsw-alias-bg-base)',
      layer1: 'var(--dsw-alias-bg-layer-1, rgba(127,127,127,.04))',
      layer2: 'var(--dsw-alias-bg-layer-2, rgba(127,127,127,.08))',
      border: 'var(--dsw-alias-border-l2, rgba(127,127,127,.25))',
      border1: 'var(--dsw-alias-border-l1, rgba(127,127,127,.15))',
      label: 'var(--dsw-alias-brand-primary, #4d6bfe)',
      primary: 'var(--dsw-alias-label-primary, inherit)',
      muted: 'var(--dsw-alias-label-secondary, #888)',
      faint: 'var(--dsw-alias-label-tertiary, #999)',
      hover: 'var(--dsw-alias-interactive-bg-hover, rgba(127,127,127,.12))',
      accent: 'var(--dsw-alias-state-business-primary, #4d6bfe)',
      error: 'var(--dsw-alias-state-error-primary, #f25a5a)',
      red: '#e5484d',
      green: '#2f9e6b',
    };
    const SMALL = 'var(--dsh-content-font-size-secondary, 12.5px)';
    const MONO = 'ui-monospace, SFMono-Regular, Menlo, monospace';

    // What the host last said about the user's preferences; result rows read it too.
    const prefs = { upColor: 'red' };

    const getJson = (url) => fetch(url, { cache: 'no-store', credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null));
    const postJson = (url, body) =>
      fetch(url, { method: 'POST', cache: 'no-store', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) }).then((r) => (r.ok ? r.json() : null));

    /** This browser's memory of small choices (welcome card seen, recent workflows). */
    const memory = {
      get(key, fallback) {
        try {
          const raw = globalThis.localStorage?.getItem(`dsh-finance:${key}`);
          return raw === null || raw === undefined ? fallback : JSON.parse(raw);
        } catch {
          return fallback;
        }
      },
      set(key, value) {
        try {
          globalThis.localStorage?.setItem(`dsh-finance:${key}`, JSON.stringify(value));
        } catch {
          // A private window remembers nothing.
        }
      },
    };

    /** An Enter that confirms an input method's candidate (Chinese, Japanese…) is not a submit. */
    const composing = (e) => Boolean(e?.nativeEvent?.isComposing || e?.isComposing || e?.keyCode === 229);

    const copyText = (text) => {
      try {
        const p = globalThis.navigator?.clipboard?.writeText(text);
        return p && typeof p.then === 'function' ? p.then(() => true, () => false) : Promise.resolve(false);
      } catch {
        return Promise.resolve(false);
      }
    };

    // --- styles ----------------------------------------------------------------------
    // One sheet for the panel (.dfp) and the conversation rows (.dfr), in Harness's colours.

    const CSS = `
.dfp,.dfr{--a:var(--dsw-alias-state-business-primary,#4d6bfe);--bg:var(--dsw-alias-bg-base,#fff);--l1:var(--dsw-alias-bg-layer-1,rgba(127,127,127,.04));--l2:var(--dsw-alias-bg-layer-2,rgba(127,127,127,.08));--b1:var(--dsw-alias-border-l1,rgba(127,127,127,.15));--b2:var(--dsw-alias-border-l2,rgba(127,127,127,.25));--fg:var(--dsw-alias-label-primary,inherit);--mu:var(--dsw-alias-label-secondary,#888);--fa:var(--dsw-alias-label-tertiary,#999);--hv:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.12));--er:var(--dsw-alias-state-error-primary,#f25a5a);--ok:#2f9e6b;--wn:#c4790f;--mono:ui-monospace,SFMono-Regular,Menlo,monospace;--fs:var(--dsh-content-font-size,13.5px);--fs2:var(--dsh-content-font-size-secondary,12.5px);--as:color-mix(in srgb,var(--a) 12%,transparent);--ring:0 0 0 3px color-mix(in srgb,var(--a) 22%,transparent)}
.dfp{position:relative;height:100%;display:flex;flex-direction:column;font-size:var(--fs);color:var(--fg);background:var(--bg);min-width:0;container-type:inline-size}
.dfp *{box-sizing:border-box}
.dfp button{font:inherit;color:inherit}
.dfp-head{display:flex;align-items:center;gap:8px;padding:12px 16px 6px}
.dfp-title{font-weight:650;font-size:16px}
.dfp-tabs{display:flex;gap:2px;padding:0 12px;border-bottom:1px solid var(--b1);overflow-x:auto}
.dfp-tab{display:inline-flex;align-items:center;gap:6px;font-size:var(--fs2);padding:8px 12px;border:0;background:transparent;cursor:pointer;color:var(--mu);border-bottom:2px solid transparent;margin-bottom:-1px;white-space:nowrap;transition:color .12s}
.dfp-tab:hover{color:var(--fg)}
.dfp-tab.on{color:var(--fg);font-weight:600;border-bottom-color:var(--a)}
.dfp-count{font-size:11px;font-weight:500;color:var(--fa);background:var(--l2);border-radius:9px;padding:0 6px;line-height:17px}
.dfp-body{flex:1;overflow-y:auto;padding:14px 16px 20px;display:flex;flex-direction:column;gap:14px}
.dfp-foot{padding:6px 16px 9px;font-size:11px;color:var(--fa);border-top:1px solid var(--b1)}
.dfp-card{background:var(--l1);border:1px solid var(--b1);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:10px;min-width:0}
.dfp-card-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dfp-card-t{font-weight:600}
.dfp-muted{font-size:var(--fs2);color:var(--mu);line-height:1.55}
.dfp-faint{font-size:11.5px;color:var(--fa);line-height:1.5}
.dfp-sp{flex:1}
.dfp-mono{font-family:var(--mono)}
.dfp-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;font-size:var(--fs2);line-height:18px;padding:5px 12px;border-radius:8px;border:1px solid var(--b2);background:transparent;cursor:pointer;white-space:nowrap;transition:background .12s,border-color .12s,opacity .12s}
.dfp-btn:hover{background:var(--hv)}
.dfp-btn:focus-visible,.dfp-chip:focus-visible,.dfp-wf:focus-visible,.dfp-tab:focus-visible,.dfp-ibtn:focus-visible,.dfp-link:focus-visible{outline:none;box-shadow:var(--ring)}
.dfp-btn.pri{background:var(--a);border-color:transparent;color:#fff}
.dfp-btn.pri:hover{background:color-mix(in srgb,var(--a) 88%,#000)}
.dfp-btn.ghost{border-color:transparent}
.dfp-btn.sm{font-size:12px;padding:3px 9px;border-radius:7px}
.dfp-btn.lg{padding:8px 16px;font-size:var(--fs)}
.dfp-btn:disabled{opacity:.5;cursor:default}
.dfp-btn:disabled:hover{background:transparent}
.dfp-btn.pri:disabled:hover{background:var(--a)}
.dfp-ibtn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:7px;border:0;background:transparent;color:var(--mu);cursor:pointer;flex:none}
.dfp-ibtn:hover{background:var(--hv);color:var(--fg)}
.dfp-link{border:0;background:none;padding:0;color:var(--a);cursor:pointer;font-size:var(--fs2);display:inline-flex;align-items:center;gap:4px;border-radius:4px}
.dfp-link:hover{text-decoration:underline}
.dfp-input{font:inherit;font-size:var(--fs2);padding:7px 10px;border-radius:8px;border:1px solid var(--b2);background:var(--bg);color:var(--fg);outline:none;min-width:0;width:100%;transition:border-color .12s,box-shadow .12s}
.dfp-input:focus{border-color:var(--a);box-shadow:var(--ring)}
.dfp-input::placeholder{color:var(--fa)}
textarea.dfp-input{resize:vertical;min-height:62px;line-height:1.5}
.dfp-search{position:relative}
.dfp-search .dfp-input{padding-left:32px}
.dfp-search>.dfp-ico{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:var(--fa);pointer-events:none}
.dfp-menu{position:absolute;z-index:20;top:calc(100% + 4px);left:0;right:0;background:var(--bg);border:1px solid var(--b2);border-radius:10px;box-shadow:0 10px 32px rgba(0,0,0,.16);overflow:hidden;max-height:320px;overflow-y:auto}
.dfp-opt{display:flex;align-items:center;gap:10px;padding:8px 10px;cursor:pointer;font-size:var(--fs2)}
.dfp-opt.on{background:var(--hv)}
.dfp-opt-empty{padding:10px;font-size:var(--fs2);color:var(--fa)}
.dfp-chip{display:inline-flex;align-items:center;gap:5px;font-size:12px;padding:4px 10px;border-radius:999px;border:1px solid var(--b2);background:transparent;cursor:pointer;white-space:nowrap;color:var(--mu);transition:background .12s,color .12s,border-color .12s}
.dfp-chip:hover{color:var(--fg);background:var(--hv)}
.dfp-chip.on{background:var(--as);border-color:color-mix(in srgb,var(--a) 45%,transparent);color:var(--a);font-weight:600}
.dfp-chips{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.dfp-seg{display:inline-flex;padding:2px;border-radius:9px;background:var(--l2);gap:2px}
.dfp-seg button{border:0;background:transparent;border-radius:7px;padding:3px 10px;font-size:12px;color:var(--mu);cursor:pointer;white-space:nowrap}
.dfp-seg button.on{background:var(--bg);color:var(--fg);font-weight:600;box-shadow:0 1px 2px rgba(0,0,0,.1)}
.dfp-badge{display:inline-flex;align-items:center;gap:4px;font-size:11px;line-height:16px;padding:1px 7px;border-radius:6px;background:var(--l2);color:var(--mu);white-space:nowrap;font-weight:500}
.dfp-badge.ok{background:color-mix(in srgb,var(--ok) 13%,transparent);color:var(--ok)}
.dfp-badge.wn{background:color-mix(in srgb,var(--wn) 14%,transparent);color:var(--wn)}
.dfp-badge.ac{background:var(--as);color:var(--a)}
.dfp-badge.er{background:color-mix(in srgb,var(--er) 13%,transparent);color:var(--er)}
.dfp-mk{font-size:10px;line-height:14px;padding:0 4px;border-radius:4px;border:1px solid var(--b2);color:var(--fa);font-weight:600}
.dfp-switch{position:relative;width:34px;height:20px;border-radius:10px;border:0;background:var(--b2);cursor:pointer;flex:none;transition:background .15s;padding:0}
.dfp-switch::after{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:transform .15s}
.dfp-switch.on{background:var(--a)}
.dfp-switch.on::after{transform:translateX(14px)}
.dfp-strip{display:flex;gap:8px;overflow-x:auto;padding-bottom:2px;scrollbar-width:thin}
.dfp-idx{flex:none;min-width:104px;padding:8px 11px;border-radius:10px;background:var(--l1);border:1px solid var(--b1);cursor:pointer;text-align:left;transition:border-color .12s,background .12s}
.dfp-idx:hover{background:var(--hv)}
.dfp-idx.on{border-color:var(--a);box-shadow:var(--ring)}
.dfp-table{display:flex;flex-direction:column}
.dfp-tr{display:grid;grid-template-columns:minmax(0,1.7fr) 1fr .95fr 1fr .7fr;gap:10px;align-items:center;padding:8px 6px;border-bottom:1px solid var(--b1);font-size:var(--fs2)}
.dfp-tr.th{font-size:11.5px;color:var(--fa);padding:0 6px 6px}
.dfp-tr.row{cursor:pointer;border-radius:8px;transition:background .1s}
.dfp-tr.row:hover{background:var(--hv)}
.dfp-tr.row.open{background:var(--l2);border-bottom-color:transparent}
.dfp-th{border:0;background:none;padding:0;color:inherit;font-size:inherit;cursor:pointer;text-align:right;display:inline-flex;justify-content:flex-end;align-items:center;gap:2px}
.dfp-th:hover{color:var(--fg)}
.dfp-th.on{color:var(--fg);font-weight:600}
.dfp-r{text-align:right;font-family:var(--mono)}
.dfp-name{min-width:0}
.dfp-name>div:first-child{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dfp-pill{display:inline-block;min-width:68px;text-align:right;padding:1px 7px;border-radius:6px;font-family:var(--mono);font-size:12px}
.dfp-detail{margin:2px 0 8px;padding:14px;border-radius:12px;background:var(--bg);border:1px solid var(--b1);display:flex;flex-direction:column;gap:12px;animation:dfp-in .18s ease-out}
.dfp-stats{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px 14px}
.dfp-stat{display:flex;justify-content:space-between;gap:8px;font-size:12px;border-bottom:1px dashed var(--b1);padding:3px 0}
.dfp-stat>span:first-child{color:var(--fa)}
.dfp-stat>span:last-child{font-family:var(--mono)}
.dfp-acts{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.dfp-act{display:flex;flex-direction:column;align-items:flex-start;gap:3px;padding:9px 11px;border-radius:10px;border:1px solid var(--b1);background:var(--l1);cursor:pointer;text-align:left;transition:border-color .12s,background .12s,transform .12s}
.dfp-act:hover{border-color:color-mix(in srgb,var(--a) 50%,transparent);background:var(--as)}
.dfp-act:active{transform:scale(.98)}
.dfp-act b{font-size:var(--fs2);display:inline-flex;align-items:center;gap:6px}
.dfp-act>span{font-size:11.5px;color:var(--mu)}
.dfp-ask{display:flex;gap:8px}
.dfp-ask .dfp-input{flex:1}
.dfp-welcome{background:linear-gradient(135deg,var(--as),transparent 70%),var(--l1)}
.dfp-ways{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:10px}
.dfp-way{display:flex;flex-direction:column;gap:7px;padding:11px 12px;border-radius:10px;background:var(--bg);border:1px solid var(--b1)}
.dfp-way-h{display:flex;align-items:center;gap:8px;font-weight:600;font-size:var(--fs2)}
.dfp-num{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;background:var(--as);color:var(--a);font-size:11.5px;font-weight:700;flex:none}
.dfp-eg{display:block;width:100%;text-align:left;border:1px dashed var(--b2);background:transparent;border-radius:8px;padding:5px 9px;font-size:12px;color:var(--mu);cursor:pointer;transition:background .12s,color .12s,border-color .12s}
.dfp-eg:hover{background:var(--as);color:var(--fg);border-color:color-mix(in srgb,var(--a) 50%,transparent)}
.dfp-code{font-family:var(--mono);font-size:12px;background:var(--l2);border-radius:5px;padding:1px 6px}
.dfp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}
.dfp-grid.big{grid-template-columns:repeat(auto-fill,minmax(270px,1fr))}
.dfp-wf{display:flex;flex-direction:column;gap:7px;text-align:left;padding:12px 13px;border-radius:12px;border:1px solid var(--b1);background:var(--l1);cursor:pointer;min-width:0;transition:border-color .14s,background .14s,box-shadow .14s,transform .14s}
.dfp-wf:hover{border-color:color-mix(in srgb,var(--a) 45%,transparent);background:var(--bg);box-shadow:0 6px 20px rgba(0,0,0,.07);transform:translateY(-1px)}
.dfp-wf:active{transform:translateY(0)}
.dfp-wf-top{display:flex;align-items:flex-start;gap:10px;min-width:0}
.dfp-wf-t{font-weight:600;line-height:1.35}
.dfp-wf-alt{font-size:11.5px;color:var(--fa);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dfp-wf-sum{font-size:12.5px;color:var(--mu);line-height:1.5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.dfp-wf.big .dfp-wf-sum{-webkit-line-clamp:3}
.dfp-wf-eg{font-size:12px;color:var(--fa);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dfp-wf-foot{display:flex;gap:5px;flex-wrap:wrap;margin-top:auto;align-items:center}
.dfp-file{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:8px;font-size:12px;font-weight:700;flex:none;color:#fff}
.dfp-file.xlsx{background:#1f8f4e}.dfp-file.pptx{background:#d0582b}.dfp-file.docx{background:#2b62c9}.dfp-file.report{background:#7656d6}
.dfp-file.sm{width:20px;height:20px;border-radius:5px;font-size:11px}
.dfp-sec{display:flex;flex-direction:column;gap:10px}
.dfp-sec-h{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}
.dfp-sec-t{font-weight:650;font-size:14px}
.dfp-steps{display:flex;align-items:stretch;gap:8px;flex-wrap:wrap}
.dfp-step{flex:1 1 160px;display:flex;gap:9px;align-items:flex-start;padding:9px 11px;border-radius:10px;background:var(--bg);border:1px solid var(--b1);font-size:12.5px;line-height:1.45}
.dfp-step b{display:block;font-size:var(--fs2)}
.dfp-empty{display:flex;flex-direction:column;align-items:center;gap:10px;padding:26px 12px;text-align:center;color:var(--mu);font-size:var(--fs2)}
.dfp-empty-ico{width:42px;height:42px;border-radius:12px;background:var(--l2);display:flex;align-items:center;justify-content:center;color:var(--fa)}
.dfp-back{position:absolute;inset:0;z-index:30;background:rgba(0,0,0,.28);animation:dfp-fade .16s ease-out}
.dfp-drawer{position:absolute;top:0;right:0;bottom:0;z-index:31;width:min(620px,100%);background:var(--bg);border-left:1px solid var(--b1);box-shadow:-16px 0 40px rgba(0,0,0,.16);display:flex;flex-direction:column;animation:dfp-slide .22s cubic-bezier(.2,.8,.2,1)}
.dfp-dh{display:flex;align-items:flex-start;gap:12px;padding:16px 18px 12px;border-bottom:1px solid var(--b1)}
.dfp-db{flex:1;overflow-y:auto;padding:16px 18px;display:flex;flex-direction:column;gap:18px}
.dfp-df{display:flex;align-items:center;gap:8px;padding:12px 18px;border-top:1px solid var(--b1);background:var(--l1)}
.dfp-label{font-size:12px;font-weight:600;color:var(--mu);display:flex;align-items:center;gap:6px}
.dfp-field{display:flex;flex-direction:column;gap:6px}
.dfp-meta{display:grid;grid-template-columns:max-content 1fr;gap:8px 14px;font-size:var(--fs2);align-items:center}
.dfp-meta>span:nth-child(odd){color:var(--fa);font-size:12px}
.dfp-tip{display:flex;gap:9px;padding:10px 12px;border-radius:10px;background:color-mix(in srgb,var(--wn) 9%,transparent);border:1px solid color-mix(in srgb,var(--wn) 25%,transparent);font-size:12.5px;line-height:1.5}
.dfp-tip.ac{background:var(--as);border-color:color-mix(in srgb,var(--a) 25%,transparent)}
.dfp-pre{font-family:var(--mono);font-size:12px;line-height:1.6;white-space:pre-wrap;word-break:break-word;background:var(--l2);border-radius:10px;padding:10px 12px;margin:0}
.dfp-tok{color:var(--a);font-weight:600}
.dfp-use{display:flex;align-items:center;gap:8px;font-size:12.5px;padding:6px 0;border-bottom:1px dashed var(--b1)}
.dfp-use:last-child{border-bottom:0}
.dfp-use>span:first-child{color:var(--fa);font-size:12px;min-width:92px}
.dfp-ol{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:6px;counter-reset:s}
.dfp-ol li{display:flex;gap:9px;align-items:flex-start;font-size:12.5px;line-height:1.5}
.dfp-ol li::before{counter-increment:s;content:counter(s);display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border-radius:50%;background:var(--l2);color:var(--mu);font-size:11px;font-weight:700;flex:none;margin-top:1px}
.dfp-toast{position:absolute;left:50%;bottom:44px;transform:translateX(-50%);z-index:40;display:flex;align-items:center;gap:10px;max-width:min(560px,calc(100% - 32px));padding:9px 12px 9px 14px;border-radius:11px;background:var(--fg,#222);color:var(--bg,#fff);box-shadow:0 10px 30px rgba(0,0,0,.25);font-size:var(--fs2);animation:dfp-up .2s cubic-bezier(.2,.8,.2,1)}
.dfp-toast .dfp-link{color:inherit;font-weight:600;text-decoration:underline}
.dfp-toast.er{background:var(--er);color:#fff}
.dfp-bar{position:sticky;bottom:-20px;margin:0 -16px -20px;padding:10px 16px;display:flex;align-items:center;gap:8px;background:var(--bg);border-top:1px solid var(--b1);box-shadow:0 -6px 18px rgba(0,0,0,.06);animation:dfp-in .18s ease-out;z-index:5}
.dfp-set{display:flex;align-items:flex-start;gap:12px;padding:10px 0;border-bottom:1px solid var(--b1)}
.dfp-set:last-child{border-bottom:0;padding-bottom:0}
.dfp-set-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.dfp-set-t{font-size:var(--fs2);font-weight:600}
.dfp-status{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:600}
.dfp-dot{width:7px;height:7px;border-radius:50%;background:var(--fa)}
.dfp-dot.ok{background:var(--ok);box-shadow:0 0 0 3px color-mix(in srgb,var(--ok) 20%,transparent)}
.dfp-dot.live{background:var(--ok);animation:dfp-pulse 2s ease-in-out infinite}
.dfp-skel{border-radius:6px;background:linear-gradient(90deg,var(--l2),var(--hv),var(--l2));background-size:200% 100%;animation:dfp-shim 1.2s linear infinite}
.dfp-spin{animation:dfp-rot .9s linear infinite}
.dfp-code-big{font-family:var(--mono);font-size:26px;letter-spacing:6px;font-weight:700;padding:8px 14px;border-radius:10px;background:var(--l2);display:inline-block}
.dfp-hero{display:flex;flex-direction:column;gap:14px;padding:20px;border-radius:14px;border:1px solid var(--b1);background:linear-gradient(160deg,var(--as),transparent 60%),var(--l1)}
.dfp-ben{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px}
.dfp-ben>div{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.45;padding:9px 10px;border-radius:10px;background:var(--bg);border:1px solid var(--b1)}
.dfp-bal{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px}
.dfp-bal>div{padding:12px 14px;border-radius:12px;background:var(--l1);border:1px solid var(--b1)}
.dfp-ptr{display:grid;grid-template-columns:minmax(0,1.6fr) .7fr .9fr 1fr 1.1fr;gap:10px;align-items:center;padding:8px 6px;border-bottom:1px solid var(--b1);font-size:var(--fs2)}
.dfp-ptr.th{font-size:11.5px;color:var(--fa);padding:0 6px 6px}
.dfp-ptr.row{cursor:pointer;border-radius:8px}
.dfp-ptr.row:hover{background:var(--hv)}
.dfp-chart{position:relative;user-select:none}
.dfp-chart-dot{position:absolute;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;border-radius:50%;border:2px solid var(--bg);pointer-events:none}
.dfp-chart-tip{position:absolute;top:0;padding:3px 8px;border-radius:7px;background:var(--fg,#222);color:var(--bg,#fff);font-family:var(--mono);font-size:11px;pointer-events:none;white-space:nowrap;transform:translateX(-50%)}
.dfp-chart-ax{display:flex;justify-content:space-between;font-family:var(--mono);font-size:10.5px;color:var(--fa);margin-top:3px}
.dfp-kbd{font-family:var(--mono);font-size:10.5px;padding:0 5px;border-radius:4px;border:1px solid color-mix(in srgb,currentColor 35%,transparent);opacity:.8}
@container (max-width: 620px){.dfp-hide-sm{display:none!important}.dfp-tr{grid-template-columns:minmax(0,1.6fr) 1fr .95fr}.dfp-ptr{grid-template-columns:minmax(0,1.5fr) 1fr 1.1fr}.dfp-steps{flex-direction:column}}
@keyframes dfp-in{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}
@keyframes dfp-up{from{opacity:0;transform:translate(-50%,8px)}to{opacity:1;transform:translate(-50%,0)}}
@keyframes dfp-fade{from{opacity:0}to{opacity:1}}
@keyframes dfp-slide{from{transform:translateX(28px);opacity:0}to{transform:none;opacity:1}}
@keyframes dfp-shim{from{background-position:200% 0}to{background-position:-200% 0}}
@keyframes dfp-rot{to{transform:rotate(360deg)}}
@keyframes dfp-pulse{0%,100%{box-shadow:0 0 0 0 color-mix(in srgb,var(--ok) 45%,transparent)}50%{box-shadow:0 0 0 4px color-mix(in srgb,var(--ok) 0%,transparent)}}
@media (prefers-reduced-motion: reduce){.dfp *,.dfr *{animation:none!important;transition:none!important}}
.dfr{display:flex;flex-direction:column;gap:6px;max-width:680px;padding:4px 0 10px;font-size:var(--fs2)}
.dfr-box{border:1px solid var(--b1);border-radius:10px;overflow:hidden}
.dfr-row{display:grid;gap:8px;padding:6px 10px;align-items:center}
.dfr-row:nth-child(odd){background:var(--l1)}
.dfr-h{color:var(--mu);font-size:12px;display:flex;gap:6px;align-items:baseline;flex-wrap:wrap}
.dfr a{color:var(--a);text-decoration:none}
.dfr a:hover{text-decoration:underline}
.dfr .r{text-align:right;font-family:var(--mono)}
.dfr .mono{font-family:var(--mono)}
.dfr .faint{color:var(--fa)}
.dfr-btn{align-self:flex-start;font:inherit;font-size:12px;padding:3px 10px;border-radius:7px;border:1px solid var(--b2);background:transparent;color:inherit;cursor:pointer}
.dfr-btn:hover{background:var(--hv)}
`;

    let stylesDone = false;
    function ensureStyles() {
      if (stylesDone) return;
      try {
        const doc = globalThis.document;
        if (!doc?.head || typeof doc.createElement !== 'function') return;
        let el = doc.getElementById('dsh-finance-css');
        if (!el) {
          el = doc.createElement('style');
          el.id = 'dsh-finance-css';
          doc.head.appendChild(el);
        }
        // A newer copy of the plugin replaces an older copy's sheet.
        el.textContent = CSS;
        stylesDone = true;
      } catch {
        // Without a document the inline layout still holds.
      }
    }

    // --- numbers ---------------------------------------------------------------------

    const isNum = (n) => n !== null && n !== undefined && n !== '' && Number.isFinite(Number(n));
    function fmt(n, d = 2) {
      if (!isNum(n)) return '—';
      const v = Number(n);
      return v.toLocaleString('en-US', { minimumFractionDigits: Math.abs(v) >= 1000 ? 0 : Math.min(d, 2), maximumFractionDigits: d });
    }
    function big(n, lang) {
      if (!isNum(n)) return '—';
      const v = Number(n);
      const a = Math.abs(v);
      if (lang === 'en') {
        if (a >= 1e12) return `${(v / 1e12).toFixed(2)}T`;
        if (a >= 1e9) return `${(v / 1e9).toFixed(2)}B`;
        if (a >= 1e6) return `${(v / 1e6).toFixed(2)}M`;
        return fmt(v);
      }
      if (a >= 1e12) return `${(v / 1e12).toFixed(2)}万亿`;
      if (a >= 1e8) return `${(v / 1e8).toFixed(2)}亿`;
      if (a >= 1e4) return `${(v / 1e4).toFixed(2)}万`;
      return fmt(v);
    }
    function pct(n) {
      if (!isNum(n)) return '—';
      const v = Number(n);
      return `${v > 0 ? '+' : ''}${v.toFixed(2)}%`;
    }
    /** The colour of a change, by the user's convention. */
    function tone(n) {
      if (!isNum(n) || Number(n) === 0) return C.muted;
      const up = Number(n) > 0;
      return (prefs.upColor === 'green' ? !up : up) ? C.red : C.green;
    }
    /** A soft background for a change pill. */
    const toneBg = (n) => (!isNum(n) || Number(n) === 0 ? 'var(--l2, rgba(127,127,127,.08))' : `color-mix(in srgb, ${tone(n)} 13%, transparent)`);
    const CUR = { CNY: '¥', HKD: 'HK$', USD: '$' };
    const clock = (d) => {
      try {
        return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
      } catch {
        return '';
      }
    };
    /** a, hk or us, by a canonical symbol's suffix. */
    const marketOf = (symbol) => {
      const m = /\.(SH|SZ|BJ|HK|US)$/i.exec(String(symbol ?? ''));
      if (!m) return '';
      const s = m[1].toUpperCase();
      return s === 'HK' ? 'hk' : s === 'US' ? 'us' : 'a';
    };
    const MARKET_MARK = { SH: '沪', SZ: '深', BJ: '北', HK: '港', US: '美' };
    const markOf = (symbol, lang) => {
      const m = /\.(SH|SZ|BJ|HK|US)$/i.exec(String(symbol ?? ''));
      if (!m) return '';
      return lang === 'en' ? m[1].toUpperCase() : MARKET_MARK[m[1].toUpperCase()];
    };

    // --- words -----------------------------------------------------------------------

    const DICTIONARY = {
      en: {
        title: 'Finance',
        tabMarkets: 'Markets',
        tabAccount: 'Portfolio',
        tabWorkflows: 'Workflows',
        tabSettings: 'Settings',
        refresh: 'Refresh',
        help: 'How to use',
        disclaimer: 'Data from public endpoints and your own broker account, for reference only. Not investment advice. The plugin never places orders.',
        loading: 'Loading…',
        failed: 'Could not load: {reason}',
        retry: 'Try again',
        close: 'Close',
        cancel: 'Cancel',
        copy: 'Copy',
        copied: 'Copied',
        undo: 'Undo',
        open: 'Open',
        updatedAt: 'Updated {time}',
        autoRefresh: 'refreshes every {n}s',

        welcomeTitle: 'Three ways to use Finance',
        welcomeSub: 'Data comes from public sources and, if you connect it, your own Longbridge account. Pick whichever suits you.',
        way1: 'Ask in any conversation',
        way1Sub: 'The model picks the tools and skills itself. Click an example to try it:',
        way2: 'Start a workflow',
        way2Sub: 'Pick one of {n} workflows, name a company and press Start: it runs in a new conversation and saves its files for you.',
        way2Go: 'Browse workflows',
        way3: 'Type / in the composer',
        way3Sub: 'Call any skill by name, for example',
        gotIt: 'Got it',
        eg1: 'What percentile is Kweichow Moutai’s PE at over the last two years?',
        eg2: 'Which sectors are up most today, and how much did southbound money buy?',
        eg3: 'Show CPI, PMI and LPR for the last 12 months',

        watchlist: 'Watchlist',
        addPlaceholder: 'Add a stock: code, name or pinyin (600519, 腾讯, gzmt, AAPL)',
        searching: 'Searching…',
        noMatch: 'Nothing found for “{q}”',
        added: 'In watchlist',
        addedToast: 'Added {name}',
        removedToast: 'Removed {name}',
        enterToAdd: 'Enter to add',
        emptyWatch: 'Your watchlist is empty',
        emptyWatchSub: 'Search above, or start with one of these:',
        all: 'All',
        mkA: 'A-shares',
        mkHK: 'Hong Kong',
        mkUS: 'US',
        colName: 'Name',
        colPrice: 'Price',
        colChange: 'Change',
        colMcap: 'Mkt cap',
        colPe: 'PE',
        range1m: '1M',
        range3m: '3M',
        range6m: '6M',
        range1y: '1Y',
        range3y: '3Y',
        rangeChange: 'Over the range',
        stOpen: 'Open',
        stPrev: 'Prev close',
        stHigh: 'High',
        stLow: 'Low',
        stAmount: 'Turnover',
        stTurnover: 'Turnover rate',
        stMcap: 'Mkt cap',
        stPe: 'PE (TTM)',
        stPb: 'PB',
        stHigh52: '52w high',
        stLow52: '52w low',
        delayed: 'delayed',
        aiHelp: 'Let the model work on it',
        aiHelpSub: 'Each opens a new conversation; files land in your deliverables folder.',
        moreWorkflows: 'All workflows for {name}',
        askPlaceholder: 'Ask anything about {name}…',
        ask: 'Ask',
        askPrompt: 'About {name} ({symbol}): {question}',
        removeFromWatch: 'Remove from watchlist',
        indexHint: 'Click an index for its chart',

        notConnected: 'Longbridge Securities is not connected',
        heroTitle: 'Connect Longbridge to see your portfolio here',
        heroSub: 'Sign in with your Longbridge account in the browser. No developer keys needed.',
        ben1: 'Balances, positions and P&L, refreshed every 30 seconds',
        ben2: 'One-click portfolio review by the model',
        ben3: 'Real-time Hong Kong and US prices with your own entitlement',
        safety: 'Read-only: the plugin never places, changes or cancels orders. Tokens stay on this machine.',
        connectBrowser: 'Sign in with Longbridge',
        haveKeys: 'Have an App Key? Enter it in Settings',
        noLongbridge: 'No Longbridge account?',
        reviewWithout: 'Review holdings without connecting',
        waitTitle: 'Waiting for you to approve in Longbridge',
        waitStep1: 'The sign-in page opened in a new tab (or open it below).',
        waitStep2: 'Sign in and check the code matches:',
        waitStep3: 'Approve. This page connects by itself.',
        openLink: 'Open sign-in page',
        copyCode: 'Copy code',
        connected: 'Connected',
        disconnect: 'Disconnect',
        test: 'Test connection',
        testOk: 'Connection works ({list})',
        netAssets: 'Net assets',
        cash: 'Cash',
        buyPower: 'Buying power',
        positions: 'Positions',
        noPositions: 'No stock positions.',
        colQty: 'Qty',
        colCost: 'Cost',
        colValue: 'Value',
        colPnl: 'P&L',
        review: 'Portfolio review',
        reviewSub: 'Allocation, concentration, currency and sector exposure, risks',
        addToWatch: 'Add to watchlist',

        howTitle: 'How workflows work',
        how1: 'Pick one',
        how1Sub: 'Search, or browse by role below.',
        how2: 'Fill in a little',
        how2Sub: 'Usually just a company; everything else is optional.',
        how3: 'Start',
        how3Sub: 'It runs in a new conversation; files go to {dir}.',
        howChat: 'In any conversation you can also type /skill-name, or just say what you need: the model picks skills itself.',
        hideHow: 'Hide',
        showHow: 'How it works',
        searchWorkflows: 'Search: DCF, earnings, filings, diligence, KYC…',
        featured: 'Start here',
        featuredSub: 'The quickest to try: a company name is usually enough',
        recent: 'Recent',
        commands: 'Slash commands',
        commandsSub: 'Shortcuts to type in the composer, e.g. /dcf 600519',
        onlyPublic: 'Public data only',
        found: '{n} found',
        nothingFound: 'No workflow matches “{q}”.',
        askInstead: 'Ask the model directly',
        subjectBanner: 'Company: {subject}. Workflows you open start with it filled in.',
        clear: 'Clear',
        kind_skill: 'Skill',
        kind_agent: 'Agent',
        kind_command: 'Command',
        out_xlsx: 'Excel',
        out_pptx: 'PowerPoint',
        out_docx: 'Word',
        out_report: 'Report',
        data_public: 'Public data',
        data_yours: 'Your files',
        data_account: 'Your holdings',
        dataWhy_public: 'Name a company or topic; the plugin’s tools fetch the data from public sources.',
        dataWhy_yours: 'Works on material you provide: templates, ledgers, documents.',
        dataWhy_account: 'Reads your Longbridge account once connected, or holdings you paste.',
        youGet: 'You get',
        dataLabel: 'Data',
        cmdLabel: 'Shortcut',
        skillLabel: 'Runs skill',
        steps: 'How it runs',
        fillIn: 'Fill in',
        optional: 'optional',
        fromWatch: 'From your watchlist:',
        preview: 'What will be sent',
        edit: 'Edit',
        resetPrompt: 'Reset',
        editedNote: 'Edited by hand; the fields above no longer change it.',
        inChat: 'Use it in any conversation',
        typeSkill: 'Type',
        typeCommand: 'Or the shortcut',
        sayIt: 'Or just say',
        original: 'Full description',
        originalEn: 'Full description (English original)',
        originalZh: 'Full description (Chinese original)',
        start: 'Start',
        starting: 'Starting…',
        startNote: 'Opens a new conversation in {dir}',
        copyPrompt: 'Copy prompt',
        startedToast: 'Started “{title}”',
        startFailed: 'Could not start: {reason}',
        argLabel: 'Argument',

        lbSection: 'Longbridge Securities',
        lbSectionSub: 'Your own account, read-only.',
        lbRegion: 'Access point',
        regionCn: 'Mainland China',
        regionGlobal: 'Global',
        lbQuotes: 'Hong Kong and US prices from Longbridge',
        lbQuotesSub: 'Uses your account’s real-time entitlement; falls back to public sources.',
        apikeyToggle: 'Use an App Key instead (legacy)',
        apikeyHint: 'From open.longbridge.com → user center. Stored in Harness credentials on this machine, never shown again.',
        saveVerify: 'Save and verify',
        dataSection: 'Data sources',
        secContact: 'SEC contact e-mail',
        secHint: 'SEC EDGAR asks every client to say who it is; needed to read US filings. Sent only to sec.gov.',
        secInvalid: 'That does not look like an e-mail address.',
        workSection: 'Deliverables',
        workdir: 'Folder for conversations started here',
        workdirHint: 'Excel models, decks and downloaded filings go to out/ inside it.',
        lookSection: 'Display',
        upColor: 'Up / down colours',
        upRed: 'Red up',
        upGreen: 'Green up',
        skillsSection: 'Skills for the model',
        skillsSub: 'Groups you switch off disappear from the model’s catalog, the / menu and Workflows, which saves context.',
        allOn: 'Turn all on',
        nSkills: '{n} skills',
        unsaved: 'Unsaved changes',
        discard: 'Discard',
        save: 'Save',
        saved: 'Settings saved',
        expires: 'token valid until {date}',
        mode_oauth: 'signed in',
        mode_apikey: 'App Key',

        helpTitle: 'Using Finance',
        helpTools: 'Tools the model can use',
        helpData: 'Where data comes from',
        helpDataText: 'Quotes, statements, filings and macro come straight from East Money, Tencent, CNINFO, HKEXnews and SEC public endpoints; Hong Kong public prices are about 15 minutes late. Check key figures against the filing (finance_document reads it with page numbers). Your Longbridge account is read only when connected.',
        helpFiles: 'Where files go',
        helpFilesText: 'Conversations started from this panel work in {dir}; models, decks and filings are saved under out/ there. In other conversations, files go to that conversation’s folder.',
        showWelcome: 'Show the welcome card again',

        openPanel: 'Open in Finance panel',
        filingsHead: '{name} filings · {total}',
        toolSearch: 'Search',
        toolQuote: 'Quotes',
        toolHistory: 'K-line',
        toolFinancials: 'Financials',
        toolCompany: 'Company',
        toolFilings: 'Filings',
        toolDocument: 'Document',
        toolMarket: 'Market',
        toolMacro: 'Macro',
        toolAccount: 'Account',
        toolWatchlist: 'Watchlist',
        toolDesc_finance_search: 'Find a stock by code, name or pinyin',
        toolDesc_finance_quote: 'Prices and valuation, many at once',
        toolDesc_finance_history: 'K-lines; A-share valuation percentiles',
        toolDesc_finance_financials: 'Income, balance sheet, cash flow, ratios',
        toolDesc_finance_company: 'Company profile',
        toolDesc_finance_filings: 'Announcements: CNINFO, HKEXnews, SEC',
        toolDesc_finance_document: 'Read a filing by page, search it',
        toolDesc_finance_market: 'Indices, boards, movers, Stock Connect',
        toolDesc_finance_macro: 'China CPI, PPI, PMI, M2, GDP, LPR…',
        toolDesc_finance_account: 'Your Longbridge account, read-only',
        toolDesc_finance_watchlist: 'The watchlist in this panel',
        period_day: 'daily',
        period_week: 'weekly',
        period_month: 'monthly',
        period_1m: '1-minute',
        period_5m: '5-minute',
        period_15m: '15-minute',
        period_30m: '30-minute',
        period_60m: '60-minute',
        statement_income: 'income statement',
        statement_balance: 'balance sheet',
        statement_cashflow: 'cash flow statement',
        statement_indicators: 'key indicators',
        working: 'working…',
        promptLead: 'Follow this skill for the task below; ask me for anything missing.',
      },
      zh: {
        title: '金融',
        tabMarkets: '行情',
        tabAccount: '持仓',
        tabWorkflows: '工作流',
        tabSettings: '设置',
        refresh: '刷新',
        help: '使用指南',
        disclaimer: '数据来自公开接口和你自己的券商账户，仅供参考，不构成投资建议。插件从不下单。',
        loading: '加载中…',
        failed: '加载失败：{reason}',
        retry: '再试一次',
        close: '关闭',
        cancel: '取消',
        copy: '复制',
        copied: '已复制',
        undo: '撤销',
        open: '打开',
        updatedAt: '更新于 {time}',
        autoRefresh: '每 {n} 秒自动刷新',

        welcomeTitle: '三种用法，挑顺手的',
        welcomeSub: '数据来自公开接口；连接长桥后，也能读你自己的账户。',
        way1: '在任何对话里直接问',
        way1Sub: '模型会自己挑工具和技能。点一个例子试试：',
        way2: '用工作流一键开工',
        way2Sub: '{n} 个工作流任选，填上公司点「开始」，就在新会话里跑完，文件自动保存。',
        way2Go: '浏览工作流',
        way3: '在输入框里打 /',
        way3Sub: '按名字调用任何技能，例如',
        gotIt: '知道了',
        eg1: '贵州茅台的 PE 在近两年处于什么分位？',
        eg2: '今天哪些行业板块涨得最多？南向资金买了多少？',
        eg3: '列出最近 12 个月的 CPI、PMI 和 LPR',

        watchlist: '自选',
        addPlaceholder: '添加自选：代码、名称或拼音（600519、腾讯、gzmt、AAPL）',
        searching: '搜索中…',
        noMatch: '没有找到「{q}」',
        added: '已在自选',
        addedToast: '已添加 {name}',
        removedToast: '已移除 {name}',
        enterToAdd: '回车添加',
        emptyWatch: '自选还是空的',
        emptyWatchSub: '在上面搜索添加，或者从这几只开始：',
        all: '全部',
        mkA: 'A 股',
        mkHK: '港股',
        mkUS: '美股',
        colName: '名称',
        colPrice: '最新价',
        colChange: '涨跌幅',
        colMcap: '总市值',
        colPe: 'PE',
        range1m: '1月',
        range3m: '3月',
        range6m: '6月',
        range1y: '1年',
        range3y: '3年',
        rangeChange: '区间涨跌',
        stOpen: '今开',
        stPrev: '昨收',
        stHigh: '最高',
        stLow: '最低',
        stAmount: '成交额',
        stTurnover: '换手率',
        stMcap: '总市值',
        stPe: '市盈率 TTM',
        stPb: '市净率',
        stHigh52: '52 周最高',
        stLow52: '52 周最低',
        delayed: '延迟',
        aiHelp: '让模型帮你',
        aiHelpSub: '每项都会开一个新会话，生成的文件放进交付文件夹。',
        moreWorkflows: '{name} 的全部工作流',
        askPlaceholder: '关于{name}，你想知道什么？',
        ask: '提问',
        askPrompt: '关于{name}（{symbol}）：{question}',
        removeFromWatch: '从自选移除',
        indexHint: '点指数看走势',

        notConnected: '还没有连接长桥证券',
        heroTitle: '连接长桥证券，在这里看持仓',
        heroSub: '在浏览器里用你的长桥账号登录授权即可，不用申请开发者密钥。',
        ben1: '资金、持仓和浮动盈亏，每 30 秒刷新',
        ben2: '一键让模型做持仓体检',
        ben3: '港美股用你账户自己的实时行情权限',
        safety: '只读：插件从不下单、改单、撤单。授权只保存在本机。',
        connectBrowser: '用长桥账号登录',
        haveKeys: '已有 App Key？去设置里填写',
        noLongbridge: '没有长桥账户？',
        reviewWithout: '不连接，直接做持仓体检',
        waitTitle: '等你在长桥完成授权',
        waitStep1: '授权页已在新标签页打开（没打开就点下面的按钮）。',
        waitStep2: '登录长桥，确认页面上的验证码是：',
        waitStep3: '点同意授权，这里会自动连上。',
        openLink: '打开授权页',
        copyCode: '复制验证码',
        connected: '已连接',
        disconnect: '断开',
        test: '测试连接',
        testOk: '连接正常（{list}）',
        netAssets: '净资产',
        cash: '现金',
        buyPower: '购买力',
        positions: '持仓',
        noPositions: '没有股票持仓。',
        colQty: '数量',
        colCost: '成本',
        colValue: '市值',
        colPnl: '浮动盈亏',
        review: '持仓体检',
        reviewSub: '看分布、集中度、币种和行业敞口，标出风险',
        addToWatch: '加入自选',

        howTitle: '工作流怎么用',
        how1: '选一个',
        how1Sub: '搜索，或按下面的分类浏览。',
        how2: '填一点信息',
        how2Sub: '多数只要一个公司，其他都可以不填。',
        how3: '点开始',
        how3Sub: '在新会话里自动执行，文件存到 {dir}。',
        howChat: '在任何对话里也可以输入 /技能名，或者直接说需求，模型会自己挑技能。',
        hideHow: '收起',
        showHow: '怎么用',
        searchWorkflows: '搜索：DCF、财报、公告、尽调、KYC……',
        featured: '从这里开始',
        featuredSub: '上手最快的几个，通常给个公司名就够',
        recent: '最近用过',
        commands: '斜杠命令',
        commandsSub: '在输入框里输入的快捷方式，例如 /dcf 600519',
        onlyPublic: '只看开箱即用',
        found: '找到 {n} 个',
        nothingFound: '没有找到和「{q}」相关的工作流。',
        askInstead: '直接交给模型',
        subjectBanner: '研究对象：{subject}。打开任何工作流都会自动填上。',
        clear: '清除',
        kind_skill: '技能',
        kind_agent: '智能体',
        kind_command: '命令',
        out_xlsx: 'Excel',
        out_pptx: 'PPT',
        out_docx: 'Word',
        out_report: '报告',
        data_public: '开箱即用',
        data_yours: '需要你的资料',
        data_account: '长桥或持仓表',
        dataWhy_public: '给出公司或主题即可，数据由插件的工具从公开来源获取。',
        dataWhy_yours: '要用你提供的资料：模板、账务数据、文件等。',
        dataWhy_account: '连接长桥后读你的账户；没连也可以贴持仓。',
        youGet: '产出',
        dataLabel: '数据',
        cmdLabel: '快捷命令',
        skillLabel: '对应技能',
        steps: '怎么做',
        fillIn: '填写',
        optional: '可选',
        fromWatch: '从自选里选：',
        preview: '将发给模型的内容',
        edit: '编辑',
        resetPrompt: '还原',
        editedNote: '已手动修改，上面的字段不再改动它。',
        inChat: '在任何对话里也能这样用',
        typeSkill: '输入',
        typeCommand: '或快捷命令',
        sayIt: '或直接说',
        original: '完整说明',
        originalEn: '完整说明（英文原文）',
        originalZh: '完整说明（中文原文）',
        start: '开始',
        starting: '正在开始…',
        startNote: '在 {dir} 开一个新会话',
        copyPrompt: '复制提示词',
        startedToast: '已开始「{title}」',
        startFailed: '没能开始：{reason}',
        argLabel: '参数',

        lbSection: '长桥证券',
        lbSectionSub: '你自己的账户，只读。',
        lbRegion: '接入点',
        regionCn: '中国大陆',
        regionGlobal: '全球',
        lbQuotes: '港股、美股行情用长桥',
        lbQuotesSub: '用你账户自己的实时权限，取不到时回退到公开数据源。',
        apikeyToggle: '改用 App Key（旧方式）',
        apikeyHint: '在 open.longbridge.com 用户中心获取。保存在本机的 Harness 凭据里，不会再显示。',
        saveVerify: '保存并验证',
        dataSection: '数据源',
        secContact: 'SEC 联系邮箱',
        secHint: 'SEC EDGAR 要求每个客户端注明联系方式，填了才能读美股公告。邮箱只发给 sec.gov。',
        secInvalid: '这看起来不像邮箱地址。',
        workSection: '交付文件夹',
        workdir: '从面板开的会话放在这里',
        workdirHint: 'Excel 模型、PPT 和下载的公告原文都放在其中的 out/ 下。',
        lookSection: '显示',
        upColor: '涨跌颜色',
        upRed: '红涨绿跌',
        upGreen: '绿涨红跌',
        skillsSection: '提供给模型的技能',
        skillsSub: '关掉的分组不会出现在模型的技能目录、输入框的 / 菜单和工作流里，能省一些上下文。',
        allOn: '全部打开',
        nSkills: '{n} 个技能',
        unsaved: '有未保存的修改',
        discard: '放弃',
        save: '保存',
        saved: '设置已保存',
        expires: '授权有效期至 {date}',
        mode_oauth: '账号登录',
        mode_apikey: 'App Key',

        helpTitle: '金融插件使用指南',
        helpTools: '模型能用的工具',
        helpData: '数据从哪里来',
        helpDataText: '行情、财报、公告和宏观数据直接从东方财富、腾讯行情、巨潮资讯、港交所披露易和 SEC 的公开接口获取；港股公开行情约延迟 15 分钟。关键数字请和公告原文核对（finance_document 能按页读原文）。连接长桥后才会读你的账户。',
        helpFiles: '文件放在哪里',
        helpFilesText: '从面板开的会话都在 {dir} 里工作，模型、PPT 和公告原文保存在其中的 out/ 下；在别的会话里，文件放在那个会话自己的文件夹。',
        showWelcome: '重新显示欢迎卡片',

        openPanel: '在金融面板打开',
        filingsHead: '{name} 公告 · 共 {total} 条',
        toolSearch: '搜索',
        toolQuote: '行情',
        toolHistory: 'K 线',
        toolFinancials: '财报',
        toolCompany: '公司',
        toolFilings: '公告',
        toolDocument: '原文',
        toolMarket: '市场',
        toolMacro: '宏观',
        toolAccount: '账户',
        toolWatchlist: '自选',
        toolDesc_finance_search: '按代码、名称、拼音找股票',
        toolDesc_finance_quote: '行情和估值，一次查多只',
        toolDesc_finance_history: 'K 线；A 股估值历史分位',
        toolDesc_finance_financials: '三大报表和主要指标',
        toolDesc_finance_company: '公司概况',
        toolDesc_finance_filings: '公告：巨潮、披露易、SEC',
        toolDesc_finance_document: '按页读公告原文、搜关键词',
        toolDesc_finance_market: '指数、板块、涨跌榜、南北向资金',
        toolDesc_finance_macro: 'CPI、PPI、PMI、M2、GDP、LPR……',
        toolDesc_finance_account: '你的长桥账户，只读',
        toolDesc_finance_watchlist: '本面板的自选股',
        period_day: '日线',
        period_week: '周线',
        period_month: '月线',
        period_1m: '1 分钟',
        period_5m: '5 分钟',
        period_15m: '15 分钟',
        period_30m: '30 分钟',
        period_60m: '60 分钟',
        statement_income: '利润表',
        statement_balance: '资产负债表',
        statement_cashflow: '现金流量表',
        statement_indicators: '主要指标',
        working: '进行中…',
        promptLead: '请按这个技能的流程完成下面的任务，缺什么信息先问我。',
      },
    };
    const langOf = () => {
      try {
        if (typeof localeRef?.resolveText === 'function') {
          const lang = localeRef.resolveText({ en: 'en', zh: 'zh' });
          if (lang === 'en' || lang === 'zh') return lang;
        }
      } catch {
        // The page's language below.
      }
      try {
        return String(globalThis.document?.documentElement?.lang || globalThis.navigator?.language || 'zh').toLowerCase().startsWith('en') ? 'en' : 'zh';
      } catch {
        return 'zh';
      }
    };
    function fallbackT(key, params) {
      const dict = DICTIONARY[langOf()] ?? DICTIONARY.zh;
      let s = dict[key] ?? DICTIONARY.en[key] ?? key;
      for (const [k, v] of Object.entries(params ?? {})) s = s.split(`{${k}}`).join(String(v));
      return s;
    }

    /** One language of a `{zh, en}` text, or of a `[zh, en]` pair. */
    function L(text, lang) {
      if (Array.isArray(text)) return String((lang === 'en' ? text[1] : text[0]) ?? text[0] ?? '');
      if (text && typeof text === 'object') return String(text[lang] ?? text.zh ?? text.en ?? '');
      return text === null || text === undefined ? '' : String(text);
    }
    const other = (lang) => (lang === 'en' ? 'zh' : 'en');

    // --- the guide (lib/guide.mjs, sent with /state) -----------------------------------

    /** A skill, agent or command's name in `lang`. */
    const titleOf = (e, lang) => (e?.guide ? L(e.guide, lang) : (e?.name ?? ''));
    /** What a card or drawer is headed with: a command as you type it. */
    const headOf = (e, lang) => (e?.kind === 'command' ? `/${e.name}` : titleOf(e, lang));
    /** The line under the name: the other language and the slug; for a command, its skill and argument. */
    const altOf = (e, lang) => {
      if (e?.kind === 'command') return [titleOf(e, lang), e.guide?.arg ? L(e.guide.arg, lang) : ''].filter(Boolean).join(' · ');
      const alt = e?.guide ? L(e.guide, other(lang)) : '';
      return [alt && alt !== titleOf(e, lang) ? alt : '', e?.name].filter(Boolean).join(' · ');
    };
    const sumOf = (e, lang) => (e?.guide?.sum ? L(e.guide.sum, lang) : String(e?.description ?? ''));
    const outsOf = (e) => (Array.isArray(e?.guide?.out) && e.guide.out.length ? e.guide.out : ['report']);
    const dataOf = (e) => e?.guide?.data ?? 'public';
    const FILE_GLYPH = { xlsx: 'X', pptx: 'P', docx: 'W', report: '≡' };

    /** Every field a workflow's form shows, `notes` last. */
    const fieldsOf = (e) => [...(Array.isArray(e?.guide?.fields) ? e.guide.fields : []).filter((k) => k !== 'notes'), 'notes'];

    /** How well `e` matches a search; 0 is no match. */
    function scoreOf(e, query) {
      const words = String(query ?? '').toLowerCase().split(/\s+/).filter(Boolean);
      if (!words.length) return 1;
      const g = e.guide ?? {};
      const names = [g.zh, g.en, e.name].filter(Boolean).join(' ').toLowerCase();
      const rest = [g.sum?.zh, g.sum?.en, L(g.ask, 'zh'), L(g.ask, 'en'), e.description, e.group].filter(Boolean).join(' ').toLowerCase();
      let score = 0;
      for (const w of words) {
        if (names.includes(w)) score += names.startsWith(w) ? 4 : 3;
        else if (rest.includes(w)) score += 1;
        else return 0;
      }
      return score;
    }

    /**
     * What the panel sends to start `entry`: the skill as a `/name` token, which
     * Harness loads into the turn directly, then the filled-in fields.
     * @param {object} entry - a /state skill row.
     * @param {Record<string, string>} values
     * @param {string} lang
     * @param {object} fields - FIELDS from /state.
     * @param {(key: string) => string} t
     */
    function promptFor(entry, values, lang, fields, t) {
      const sep = lang === 'en' ? ': ' : '：';
      const label = (k) => L(fields?.[k]?.label, lang) || k;
      const val = (k) => String(values?.[k] ?? '').trim();
      const filled = fieldsOf(entry).filter((k) => k !== 'notes' && val(k) !== '');
      const notes = val('notes');
      if (entry.kind === 'command') {
        const arg = filled.map(val).join(' ');
        return [`/${entry.name}${arg ? ` ${arg}` : ''}`, notes ? `${label('notes')}${sep}${notes}` : ''].filter(Boolean).join('\n');
      }
      const tokens = [entry.name, ...(Array.isArray(entry.guide?.also) ? entry.guide.also : [])].map((n) => `/${n}`).join(' ');
      const lines = [`${tokens} ${t('promptLead')}`];
      for (const k of filled) lines.push(`${label(k)}${sep}${val(k)}`);
      if (notes) lines.push(`${label('notes')}${sep}${notes}`);
      return lines.join('\n');
    }

    /** How a picked stock reads in a form and a prompt. */
    const subjectText = (name, symbol, lang) => (name && symbol ? (lang === 'en' ? `${name} (${symbol})` : `${name}（${symbol}）`) : (name || symbol || ''));

    // --- small parts -----------------------------------------------------------------

    function FinanceGlyph(props) {
      const size = Number(props?.size) > 0 ? Number(props.size) : 18;
      const ink = props?.active ? C.label : 'currentColor';
      return h(
        'svg',
        { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: ink, strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true' },
        h('path', { key: 'a', d: 'M3.5 20.5h17' }),
        h('path', { key: 'b', d: 'M6 16v-4M10 16V9M14 16v-6M18 16V6' }),
        h('path', { key: 'c', d: 'M4.5 11.5l5-4.5 4 2.5 6-5', strokeWidth: 1.4 }),
      );
    }

    const ICONS = {
      search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
      refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7',
      close: 'M6 6l12 12M18 6L6 18',
      right: 'M9 6l6 6-6 6',
      down: 'M6 9l6 6 6-6',
      plus: 'M12 5v14M5 12h14',
      check: 'M5 12.5l4.5 4.5L19 7.5',
      copy: 'M9 9h10v10H9zM5 15V5h10',
      play: 'M8 5.5v13l10.5-6.5z',
      spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.5 2.5M15.2 15.2l2.5 2.5M6.3 17.7l2.5-2.5M15.2 8.8l2.5-2.5',
      chat: 'M5 5h14v10H9l-4 4z',
      lock: 'M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z',
      help: 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 1-1 1.7v.5M12 17.5v.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
      info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7.5v.01',
      star: 'M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z',
      clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
      edit: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
      folder: 'M3 6.5h6l2 2h10V19H3z',
      wallet: 'M4 7h15v12H4zM4 7l11-3v3M15 13h2',
      chart: 'M4 19h16M7 15l4-4 3 3 5-6',
      key: 'M14 10a4 4 0 1 0-3.5 4l1.5 1.5h2v2h2v2h3v-3l-5-5',
      terminal: 'M4 5h16v14H4zM8 10l3 2-3 2M13 14h3',
      ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
      trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
      layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
      gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19 12l2-1-1-3-2 .2-1.5-1.5L16.7 4l-3-1-1 2h-1.4l-1-2-3 1 .2 2L6 7.5 4 7.3 3 10.3l2 1v1.4l-2 1 1 3 2-.2L7.5 18l-.2 2 3 1 1-2h1.4l1 2 3-1-.2-2 1.5-1.5 2 .2 1-3-2-1z',
    };
    function Icon({ name, size = 14, style, className }) {
      return h(
        'svg',
        { className: `dfp-ico${className ? ` ${className}` : ''}`, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', style: { flex: 'none', ...style } },
        h('path', { d: ICONS[name] ?? ICONS.info }),
      );
    }

    function Btn({ onClick, children, primary, ghost, disabled, title, small, large, icon, busy, type }) {
      const cls = ['dfp-btn', primary ? 'pri' : '', ghost ? 'ghost' : '', small ? 'sm' : '', large ? 'lg' : ''].filter(Boolean).join(' ');
      return h(
        'button',
        { type: type ?? 'button', className: cls, onClick, disabled: disabled || busy, title, 'aria-busy': busy ? 'true' : undefined },
        busy ? h(Icon, { name: 'refresh', size: small ? 12 : 14, className: 'dfp-spin' }) : icon ? h(Icon, { name: icon, size: small ? 12 : 14 }) : null,
        children,
      );
    }

    function IconBtn({ name, onClick, title, spin }) {
      return h('button', { type: 'button', className: 'dfp-ibtn', onClick, title, 'aria-label': title }, h(Icon, { name, size: 16, className: spin ? 'dfp-spin' : '' }));
    }

    function Input({ value, onChange, placeholder, type, onKeyDown, onBlur, onFocus, style, inputRef, multiline, ariaLabel }) {
      return h(multiline ? 'textarea' : 'input', {
        ref: inputRef,
        type: multiline ? undefined : (type ?? 'text'),
        className: 'dfp-input',
        value: value ?? '',
        placeholder,
        'aria-label': ariaLabel ?? placeholder,
        onKeyDown,
        onBlur,
        onFocus,
        rows: multiline ? 3 : undefined,
        onChange: (e) => onChange(e.target.value),
        autoComplete: 'off',
        spellCheck: false,
        style,
      });
    }

    function Badge({ tone: kind, children, title }) {
      return h('span', { className: `dfp-badge${kind ? ` ${kind}` : ''}`, title }, children);
    }

    function Seg({ options, value, onChange }) {
      return h('div', { className: 'dfp-seg', role: 'radiogroup' }, options.map(([v, label]) => h('button', { key: v, type: 'button', role: 'radio', 'aria-checked': value === v, className: value === v ? 'on' : '', onClick: () => onChange(v) }, label)));
    }

    function Switch({ checked, onChange, label }) {
      return h('button', { type: 'button', role: 'switch', 'aria-checked': Boolean(checked), 'aria-label': label, className: `dfp-switch${checked ? ' on' : ''}`, onClick: () => onChange(!checked) });
    }

    const Muted = ({ children, style }) => h('div', { className: 'dfp-muted', style }, children);

    function Skeleton({ rows = 4, height = 14 }) {
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 10, padding: '4px 0' } }, Array.from({ length: rows }, (_, i) => h('div', { key: i, className: 'dfp-skel', style: { height, width: `${92 - ((i * 17) % 35)}%` } })));
    }

    function Empty({ icon, title, children }) {
      return h('div', { className: 'dfp-empty' }, h('div', { className: 'dfp-empty-ico' }, h(Icon, { name: icon ?? 'info', size: 20 })), title ? h('div', { style: { fontWeight: 600, color: C.primary } }, title) : null, children);
    }

    function FileMark({ kind, small }) {
      return h('span', { className: `dfp-file ${kind}${small ? ' sm' : ''}`, 'aria-hidden': 'true' }, FILE_GLYPH[kind] ?? '≡');
    }

    function useEscape(onEscape, active = true) {
      useEffect(() => {
        if (!active || typeof globalThis.addEventListener !== 'function') return undefined;
        const onKey = (e) => {
          if (e.key === 'Escape') onEscape();
        };
        globalThis.addEventListener('keydown', onKey);
        return () => globalThis.removeEventListener('keydown', onKey);
      }, [active]);
    }

    function useAutofocus(ref, on = true) {
      useEffect(() => {
        if (!on) return undefined;
        const id = setTimeout(() => {
          try {
            ref.current?.focus?.();
          } catch {
            // Nothing to focus.
          }
        }, 60);
        return () => clearTimeout(id);
      }, [on]);
    }

    /**
     * A line chart of `[date, value]` points: soft area, crosshair, dot and a
     * read-out of the value and its change from the first point.
     */
    function LineChart({ points, height = 150, compact }) {
      const [hover, setHover] = useState(null);
      const ref = useRef(null);
      const gid = useRef(`dfp-g${Math.random().toString(36).slice(2, 8)}`);
      const pts = (points ?? []).filter((p) => isNum(p?.[1]));
      if (pts.length < 2) return h(Muted, null, '—');
      const W = 600;
      const H = height;
      const padY = compact ? 4 : 10;
      const vals = pts.map((p) => Number(p[1]));
      const min = Math.min(...vals);
      const max = Math.max(...vals);
      const span = max - min || 1;
      const x = (i) => (i / (pts.length - 1)) * W;
      const y = (v) => padY + (1 - (v - min) / span) * (H - padY * 2);
      const first = vals[0];
      const color = tone(vals[vals.length - 1] - first);
      const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(Number(p[1])).toFixed(1)}`).join('');
      const area = `${line}L${W},${H}L0,${H}Z`;
      const onMove = (e) => {
        const box = ref.current?.getBoundingClientRect?.();
        if (!box || box.width === 0) return;
        const i = Math.round(((e.clientX - box.left) / box.width) * (pts.length - 1));
        setHover(Math.max(0, Math.min(pts.length - 1, i)));
      };
      const hv = hover === null ? null : pts[hover];
      const leftPct = hover === null ? 0 : (hover / (pts.length - 1)) * 100;
      const change = hv && first !== 0 ? ((Number(hv[1]) - first) / Math.abs(first)) * 100 : null;
      return h(
        'div',
        { className: 'dfp-chart' },
        h(
          'svg',
          { ref, viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', width: '100%', height: H, style: { display: 'block', cursor: 'crosshair', overflow: 'visible' }, onMouseMove: onMove, onMouseLeave: () => setHover(null) },
          h('defs', null, h('linearGradient', { id: gid.current, x1: 0, x2: 0, y1: 0, y2: 1 }, h('stop', { offset: '0%', stopColor: color, stopOpacity: 0.22 }), h('stop', { offset: '100%', stopColor: color, stopOpacity: 0 }))),
          compact ? null : h('line', { x1: 0, x2: W, y1: y(first), y2: y(first), stroke: C.faint, strokeWidth: 1, strokeDasharray: '2 4', vectorEffect: 'non-scaling-stroke', opacity: 0.6 }),
          h('path', { d: area, fill: `url(#${gid.current})` }),
          h('path', { d: line, fill: 'none', stroke: color, strokeWidth: 1.7, vectorEffect: 'non-scaling-stroke', strokeLinejoin: 'round' }),
          hv ? h('line', { x1: x(hover), x2: x(hover), y1: 0, y2: H, stroke: C.faint, strokeWidth: 1, vectorEffect: 'non-scaling-stroke' }) : null,
        ),
        hv ? h('div', { className: 'dfp-chart-dot', style: { left: `${leftPct}%`, top: y(Number(hv[1])), background: color } }) : null,
        hv
          ? h('div', { className: 'dfp-chart-tip', style: { left: `${Math.min(88, Math.max(12, leftPct))}%` } }, `${hv[0]}  ${fmt(hv[1], 3)}`, change === null ? null : h('span', { style: { marginLeft: 8, opacity: 0.85 } }, pct(change)))
          : null,
        compact ? null : h('div', { className: 'dfp-chart-ax' }, h('span', null, String(pts[0][0])), h('span', null, `${fmt(min)} – ${fmt(max)}`), h('span', null, String(pts[pts.length - 1][0]))),
      );
    }

    function usePoll(load, ms, deps) {
      useEffect(() => {
        let live = true;
        let timer = 0;
        const tick = () => {
          if (!live) return;
          const hidden = typeof document !== 'undefined' && document.hidden;
          Promise.resolve(hidden ? null : load())
            .catch(() => {})
            .finally(() => {
              if (live) timer = setTimeout(tick, ms);
            });
        };
        tick();
        return () => {
          live = false;
          clearTimeout(timer);
        };
      }, deps);
    }

    /**
     * A stock search box with a keyboard-driven dropdown. Controlled: `value`
     * is the text, `onPick` gets the chosen hit.
     */
    function SymbolSearch({ t, lang, value, onChange, onPick, placeholder, exclude, inputRef, autoFocus, icon = true }) {
      const [hits, setHits] = useState([]);
      const [active, setActive] = useState(0);
      const [open, setOpen] = useState(false);
      const [busy, setBusy] = useState(false);
      const timer = useRef(0);
      const skip = useRef('');
      const own = useRef(null);
      const ref = inputRef ?? own;
      useAutofocus(ref, Boolean(autoFocus));
      useEffect(() => {
        clearTimeout(timer.current);
        const q = String(value ?? '').trim();
        if (q === '' || q === skip.current) {
          setHits([]);
          setBusy(false);
          return undefined;
        }
        setBusy(true);
        timer.current = setTimeout(() => {
          getJson(`${ROUTE}/search?q=${encodeURIComponent(q)}`)
            .then((b) => {
              setHits(b?.ok ? (b.results ?? []).slice(0, 8) : []);
              setActive(0);
            })
            .catch(() => setHits([]))
            .finally(() => setBusy(false));
        }, 220);
        return () => clearTimeout(timer.current);
      }, [value]);
      const pick = (hit) => {
        if (!hit) return;
        skip.current = '';
        const next = onPick(hit);
        if (typeof next === 'string') skip.current = next.trim();
        setOpen(false);
        setHits([]);
      };
      const onKeyDown = (e) => {
        if (composing(e)) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setOpen(true);
          setActive((i) => Math.min(hits.length - 1, i + 1));
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setActive((i) => Math.max(0, i - 1));
        } else if (e.key === 'Enter' && open && hits[active]) {
          e.preventDefault();
          pick(hits[active]);
        } else if (e.key === 'Escape' && open) {
          e.stopPropagation();
          setOpen(false);
        }
      };
      const q = String(value ?? '').trim();
      const show = open && q !== '' && q !== skip.current;
      return h(
        'div',
        { className: 'dfp-search' },
        icon ? h(Icon, { name: 'search', size: 14 }) : null,
        h(Input, {
          inputRef: ref,
          value,
          placeholder,
          onKeyDown,
          onFocus: () => setOpen(true),
          onBlur: () => setTimeout(() => setOpen(false), 150),
          onChange: (v) => {
            onChange(v);
            setOpen(true);
          },
          style: icon ? undefined : { paddingLeft: 10 },
        }),
        show
          ? h(
              'div',
              { className: 'dfp-menu', role: 'listbox' },
              hits.length === 0
                ? h('div', { className: 'dfp-opt-empty' }, busy ? t('searching') : t('noMatch', { q }))
                : hits.map((x, i) => {
                    const have = Array.isArray(exclude) && exclude.includes(x.symbol);
                    return h(
                      'div',
                      { key: x.symbol, role: 'option', 'aria-selected': i === active, className: `dfp-opt${i === active ? ' on' : ''}`, onMouseDown: (e) => e.preventDefault(), onMouseMove: () => setActive(i), onClick: () => pick(x) },
                      h('span', { className: 'dfp-mk' }, markOf(x.symbol, lang) || '·'),
                      h('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, x.name),
                      h('span', { className: 'dfp-mono', style: { color: C.faint, fontSize: 12 } }, x.symbol),
                      have ? h(Badge, { tone: 'ok' }, h(Icon, { name: 'check', size: 11 }), t('added')) : i === active ? h('span', { className: 'dfp-kbd', style: { color: C.faint } }, '↵') : null,
                    );
                  }),
            )
          : null,
      );
    }

    // --- markets ---------------------------------------------------------------------

    const RANGES = [
      ['range1m', 22],
      ['range3m', 66],
      ['range6m', 130],
      ['range1y', 250],
      ['range3y', 750],
    ];
    const STARTERS = ['600519.SH', '00700.HK', '300750.SZ', 'NVDA.US', 'AAPL.US', '000300.SH'];
    const STARTER_NAMES = { '600519.SH': ['贵州茅台', 'Kweichow Moutai'], '00700.HK': ['腾讯控股', 'Tencent'], '300750.SZ': ['宁德时代', 'CATL'], 'NVDA.US': ['英伟达', 'NVIDIA'], 'AAPL.US': ['苹果', 'Apple'], '000300.SH': ['沪深300', 'CSI 300'] };
    /** The workflows a stock's detail offers in one click. */
    const QUICK = ['stock-tear-sheet', 'cn-filings-reading', 'dcf-model', 'comps-analysis'];

    function IndexStrip({ quotes, selected, onSelect }) {
      if (!quotes?.length) return h('div', { className: 'dfp-strip' }, Array.from({ length: 6 }, (_, i) => h('div', { key: i, className: 'dfp-skel', style: { flex: 'none', width: 104, height: 62, borderRadius: 10 } })));
      return h(
        'div',
        { className: 'dfp-strip', role: 'list' },
        quotes.map((q) =>
          h(
            'button',
            { key: q.symbol, type: 'button', role: 'listitem', title: `${q.symbol} ${q.time ?? ''}`, className: `dfp-idx${selected === q.symbol ? ' on' : ''}`, onClick: () => onSelect(selected === q.symbol ? null : q) },
            h('div', { style: { fontSize: 11.5, color: C.muted, whiteSpace: 'nowrap' } }, q.name ?? q.symbol),
            h('div', { style: { fontFamily: MONO, fontSize: 14, fontWeight: 650, color: tone(q.changePct) } }, fmt(q.price)),
            h('div', { style: { fontFamily: MONO, fontSize: 11.5, color: tone(q.changePct) } }, `${isNum(q.change) ? `${q.change > 0 ? '+' : ''}${fmt(q.change)} ` : ''}${pct(q.changePct)}`),
          ),
        ),
      );
    }

    function Detail({ t, lang, q, state, run, ask, onRemove, onMore }) {
      const [range, setRange] = useState(250);
      const [bars, setBars] = useState(null);
      const [error, setError] = useState('');
      const [question, setQuestion] = useState('');
      useEffect(() => {
        let live = true;
        setBars(null);
        setError('');
        getJson(`${ROUTE}/history?symbol=${encodeURIComponent(q.symbol)}&limit=${range}`).then((b) => {
          if (!live) return;
          if (b?.ok) setBars(b.bars);
          else setError(b?.reason ?? 'error');
        });
        return () => {
          live = false;
        };
      }, [q.symbol, range]);
      const name = q.name ?? q.symbol;
      const firstV = bars?.find((p) => isNum(p[1]))?.[1];
      const lastV = bars ? [...bars].reverse().find((p) => isNum(p[1]))?.[1] : null;
      const rangeChange = isNum(firstV) && isNum(lastV) && Number(firstV) !== 0 ? ((lastV - firstV) / Math.abs(firstV)) * 100 : null;
      const cur = CUR[q.currency] ?? '';
      const stats = [
        ['stOpen', fmt(q.open, 3)],
        ['stPrev', fmt(q.prevClose, 3)],
        ['stHigh', fmt(q.high, 3)],
        ['stLow', fmt(q.low, 3)],
        ['stAmount', big(q.amount, lang)],
        ['stTurnover', isNum(q.turnoverPct) ? `${fmt(q.turnoverPct)}%` : '—'],
        ...(q.index ? [] : [['stMcap', big(q.mcap, lang)], ['stPe', fmt(q.peTtm, 1)], ['stPb', fmt(q.pb, 2)]]),
        ['stHigh52', fmt(q.high52, 3)],
        ['stLow52', fmt(q.low52, 3)],
      ].filter(([, v]) => v !== '—');
      const skills = state?.skills ?? [];
      const quick = q.index ? [] : QUICK.map((n) => skills.find((e) => e.name === n)).filter(Boolean);
      const subject = subjectText(name, q.symbol, lang);
      const sendQuestion = () => {
        const text = question.trim();
        if (!text) return;
        ask(t('askPrompt', { name, symbol: q.symbol, question: text }), `${name} · ${text.slice(0, 24)}`);
        setQuestion('');
      };
      return h(
        'div',
        { className: 'dfp-detail', onClick: (e) => e.stopPropagation() },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'flex-end', gap: 12, flexWrap: 'wrap' } },
          h(
            'div',
            { style: { minWidth: 0 } },
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } }, h('span', { style: { fontWeight: 650, fontSize: 16 } }, name), h('span', { className: 'dfp-mk' }, markOf(q.symbol, lang)), h('span', { className: 'dfp-mono', style: { color: C.faint, fontSize: 12 } }, q.symbol)),
            h('div', { className: 'dfp-faint' }, [q.time ?? '', q.delayed ? t('delayed') : '', q.source ?? ''].filter(Boolean).join(' · ')),
          ),
          h('span', { className: 'dfp-sp' }),
          h('div', { style: { textAlign: 'right' } }, h('div', { style: { fontFamily: MONO, fontSize: 22, fontWeight: 700, color: tone(q.changePct), lineHeight: 1.1 } }, `${cur}${fmt(q.price, 3)}`), h('div', { style: { fontFamily: MONO, fontSize: 12.5, color: tone(q.changePct) } }, `${isNum(q.change) ? `${q.change > 0 ? '+' : ''}${fmt(q.change, 3)}  ` : ''}${pct(q.changePct)}`)),
        ),
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } },
          h(Seg, { options: RANGES.map(([k, n]) => [n, t(k)]), value: range, onChange: setRange }),
          h('span', { className: 'dfp-sp' }),
          rangeChange === null ? null : h('span', { className: 'dfp-faint' }, `${t('rangeChange')} `, h('span', { style: { color: tone(rangeChange), fontFamily: MONO, fontWeight: 600 } }, pct(rangeChange))),
        ),
        error ? h(Muted, { style: { color: C.error } }, t('failed', { reason: error })) : bars ? h(LineChart, { points: bars }) : h('div', { className: 'dfp-skel', style: { height: 150 } }),
        stats.length ? h('div', { className: 'dfp-stats' }, stats.map(([k, v]) => h('div', { key: k, className: 'dfp-stat' }, h('span', null, t(k)), h('span', null, v)))) : null,
        quick.length
          ? h(
              'div',
              { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
              h('div', { className: 'dfp-sec-h' }, h('span', { className: 'dfp-label' }, h(Icon, { name: 'spark', size: 13 }), t('aiHelp')), h('span', { className: 'dfp-faint' }, t('aiHelpSub'))),
              h(
                'div',
                { className: 'dfp-acts' },
                quick.map((e) =>
                  h(
                    'button',
                    { key: e.name, type: 'button', className: 'dfp-act', title: sumOf(e, lang), onClick: () => run(e, { company: subject, subject }) },
                    h('b', null, h(FileMark, { kind: outsOf(e)[0], small: true }), titleOf(e, lang)),
                    h('span', null, `${outsOf(e).map((o) => t(`out_${o}`)).join(' + ')} · ${sumOf(e, lang).split(/[：:，,。.]/)[0]}`),
                  ),
                ),
              ),
            )
          : null,
        h(
          'div',
          { className: 'dfp-ask' },
          h(Input, { value: question, onChange: setQuestion, placeholder: t('askPlaceholder', { name }), onKeyDown: (e) => e.key === 'Enter' && !composing(e) && sendQuestion() }),
          h(Btn, { primary: true, icon: 'chat', onClick: sendQuestion, disabled: question.trim() === '' }, t('ask')),
        ),
        h(
          'div',
          { style: { display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' } },
          q.index ? null : h('button', { type: 'button', className: 'dfp-link', onClick: () => onMore({ name, symbol: q.symbol, text: subject }) }, t('moreWorkflows', { name }), h(Icon, { name: 'right', size: 12 })),
          h('span', { className: 'dfp-sp' }),
          onRemove ? h(Btn, { small: true, ghost: true, icon: 'trash', onClick: onRemove }, t('removeFromWatch')) : null,
        ),
      );
    }

    const SORTS = { changePct: 'colChange', price: 'colPrice', mcap: 'colMcap', peTtm: 'colPe' };

    function QuoteTable({ t, lang, quotes, open, setOpen, sort, setSort, renderDetail }) {
      const th = (key, extra) => {
        const on = sort.key === key;
        const arrow = on ? (sort.dir === 'desc' ? '↓' : '↑') : '';
        const next = () => setSort(!on ? { key, dir: 'desc' } : sort.dir === 'desc' ? { key, dir: 'asc' } : { key: null, dir: 'desc' });
        return h('button', { type: 'button', className: `dfp-th${on ? ' on' : ''}${extra ? ` ${extra}` : ''}`, onClick: next }, t(SORTS[key]), arrow);
      };
      return h(
        'div',
        { className: 'dfp-table' },
        h('div', { className: 'dfp-tr th' }, h('span', null, t('colName')), th('price'), th('changePct'), th('mcap', 'dfp-hide-sm'), th('peTtm', 'dfp-hide-sm')),
        quotes.map((q) => {
          const isOpen = open === q.symbol;
          return h(
            'div',
            { key: q.symbol },
            h(
              'div',
              { className: `dfp-tr row${isOpen ? ' open' : ''}`, role: 'button', tabIndex: 0, 'aria-expanded': isOpen, onClick: () => setOpen(isOpen ? null : q.symbol), onKeyDown: (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setOpen(isOpen ? null : q.symbol)) },
              h('div', { className: 'dfp-name' }, h('div', null, q.name ?? q.symbol), h('div', { style: { display: 'flex', gap: 5, alignItems: 'center' } }, h('span', { className: 'dfp-mk' }, markOf(q.symbol, lang)), h('span', { className: 'dfp-mono', style: { fontSize: 11, color: C.faint } }, q.symbol))),
              h('span', { className: 'dfp-r', style: { color: tone(q.changePct), fontWeight: 600 } }, `${CUR[q.currency] ?? ''}${fmt(q.price, 3)}`),
              h('span', { style: { textAlign: 'right' } }, h('span', { className: 'dfp-pill', style: { color: tone(q.changePct), background: toneBg(q.changePct) } }, pct(q.changePct))),
              h('span', { className: 'dfp-r dfp-hide-sm', style: { color: C.muted } }, q.index ? '' : big(q.mcap, lang)),
              h('span', { className: 'dfp-r dfp-hide-sm', style: { color: C.muted } }, q.index ? '' : fmt(q.peTtm, 1)),
            ),
            isOpen ? renderDetail(q) : null,
          );
        }),
      );
    }

    function Welcome({ t, lang, count, ask, goWorkflows, onDismiss }) {
      const examples = ['eg1', 'eg2', 'eg3'];
      return h(
        'div',
        { className: 'dfp-card dfp-welcome' },
        h('div', { className: 'dfp-card-h' }, h(Icon, { name: 'spark', size: 16, style: { color: C.accent } }), h('span', { className: 'dfp-card-t', style: { fontSize: 15 } }, t('welcomeTitle')), h('span', { className: 'dfp-sp' }), h(IconBtn, { name: 'close', title: t('gotIt'), onClick: onDismiss })),
        h(Muted, { style: { marginTop: -4 } }, t('welcomeSub')),
        h(
          'div',
          { className: 'dfp-ways' },
          h('div', { className: 'dfp-way' }, h('div', { className: 'dfp-way-h' }, h('span', { className: 'dfp-num' }, '1'), t('way1')), h('div', { className: 'dfp-faint' }, t('way1Sub')), examples.map((k) => h('button', { key: k, type: 'button', className: 'dfp-eg', onClick: () => ask(t(k), t(k).slice(0, 28)) }, `“${t(k)}”`))),
          h('div', { className: 'dfp-way' }, h('div', { className: 'dfp-way-h' }, h('span', { className: 'dfp-num' }, '2'), t('way2')), h('div', { className: 'dfp-faint' }, t('way2Sub', { n: count })), h('div', { style: { marginTop: 'auto' } }, h(Btn, { small: true, primary: true, icon: 'layers', onClick: goWorkflows }, t('way2Go')))),
          h('div', { className: 'dfp-way' }, h('div', { className: 'dfp-way-h' }, h('span', { className: 'dfp-num' }, '3'), t('way3')), h('div', { className: 'dfp-faint' }, t('way3Sub')), h('div', { style: { display: 'flex', flexDirection: 'column', gap: 5 } }, h('span', null, h('span', { className: 'dfp-code' }, lang === 'en' ? '/stock-tear-sheet Tencent' : '/stock-tear-sheet 腾讯')), h('span', null, h('span', { className: 'dfp-code' }, '/dcf 600519')), h('span', null, h('span', { className: 'dfp-code' }, lang === 'en' ? '/earnings 00700 2026Q3' : '/earnings 00700 2026Q3')))),
        ),
        h('div', null, h(Btn, { small: true, onClick: onDismiss }, t('gotIt'))),
      );
    }

    function MarketsTab({ t, lang, state, setState, run, ask, notify, goWorkflows, setSubject, rememberQuotes }) {
      const [overview, setOverview] = useState([]);
      const [quotes, setQuotes] = useState(null);
      const [error, setError] = useState('');
      const [open, setOpen] = useState(null);
      const [index, setIndex] = useState(null);
      const [query, setQuery] = useState('');
      const [market, setMarket] = useState('all');
      const [sort, setSort] = useState({ key: null, dir: 'desc' });
      const [updated, setUpdated] = useState(null);
      const [welcome, setWelcome] = useState(() => memory.get('welcome-dismissed', false) !== true);
      const watch = state?.watchlist ?? [];
      usePoll(() => getJson(`${ROUTE}/market?view=overview`).then((b) => b?.ok && setOverview(b.quotes ?? [])), 30_000, []);
      usePoll(
        () =>
          watch.length === 0
            ? setQuotes([])
            : getJson(`${ROUTE}/quotes?symbols=${encodeURIComponent(watch.join(','))}`).then((b) => {
                if (b?.ok) {
                  setQuotes(b.quotes ?? []);
                  rememberQuotes?.(b.quotes ?? []);
                  setUpdated(new Date());
                  setError('');
                } else setError(b?.reason ?? 'error');
              }),
        15_000,
        [watch.join(',')],
      );
      const saveList = (list) => postJson(`${ROUTE}/watchlist`, { symbols: list }).then((b) => (b?.ok ? (setState((s) => ({ ...s, watchlist: b.watchlist })), true) : false));
      const add = (hit) => {
        if (watch.includes(hit.symbol)) {
          setOpen(hit.symbol);
          setQuery('');
          return '';
        }
        saveList([...watch, hit.symbol]).then((ok) => ok && notify('ok', t('addedToast', { name: hit.name ?? hit.symbol })));
        setQuery('');
        return '';
      };
      const remove = (q) => {
        const before = [...watch];
        setOpen(null);
        saveList(watch.filter((s) => s !== q.symbol)).then((ok) => ok && notify('info', t('removedToast', { name: q.name ?? q.symbol }), { label: t('undo'), run: () => saveList(before) }));
      };
      const dismiss = () => {
        memory.set('welcome-dismissed', true);
        setWelcome(false);
      };
      const markets = ['a', 'hk', 'us'].filter((m) => (quotes ?? []).some((q) => marketOf(q.symbol) === m));
      let rows = (quotes ?? []).filter((q) => market === 'all' || marketOf(q.symbol) === market);
      if (sort.key) {
        const k = sort.key;
        rows = [...rows].sort((a, b) => {
          const av = isNum(a[k]) ? Number(a[k]) : -Infinity;
          const bv = isNum(b[k]) ? Number(b[k]) : -Infinity;
          return sort.dir === 'desc' ? bv - av : av - bv;
        });
      }
      const workflows = (state?.skills ?? []).filter((e) => e.kind !== 'command').length;
      const detail = (q, onRemove) => h(Detail, { t, lang, q, state, run, ask, onRemove, onMore: (s) => (setSubject(s), goWorkflows()) });
      return h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
        welcome ? h(Welcome, { t, lang, count: workflows, ask, goWorkflows, onDismiss: dismiss }) : null,
        h(IndexStrip, { quotes: overview, selected: index?.symbol, onSelect: setIndex }),
        index ? detail(overview.find((q) => q.symbol === index.symbol) ?? index, null) : null,
        h(
          'div',
          { className: 'dfp-card' },
          h(
            'div',
            { className: 'dfp-card-h' },
            h('span', { className: 'dfp-card-t' }, t('watchlist')),
            watch.length ? h('span', { className: 'dfp-count' }, String(watch.length)) : null,
            markets.length > 1 ? h(Seg, { options: [['all', t('all')], ...markets.map((m) => [m, t(m === 'a' ? 'mkA' : m === 'hk' ? 'mkHK' : 'mkUS')])], value: market, onChange: setMarket }) : null,
            h('span', { className: 'dfp-sp' }),
            updated ? h('span', { className: 'dfp-faint', style: { display: 'inline-flex', alignItems: 'center', gap: 6 } }, h('span', { className: 'dfp-dot live' }), `${t('updatedAt', { time: clock(updated) })} · ${t('autoRefresh', { n: 15 })}`) : null,
          ),
          h(SymbolSearch, { t, lang, value: query, onChange: setQuery, onPick: add, placeholder: t('addPlaceholder'), exclude: watch }),
          error ? h(Muted, { style: { color: C.error } }, t('failed', { reason: error })) : null,
          quotes === null
            ? h(Skeleton, { rows: 5, height: 18 })
            : watch.length === 0
              ? h(
                  Empty,
                  { icon: 'star', title: t('emptyWatch') },
                  h('div', null, t('emptyWatchSub')),
                  h('div', { className: 'dfp-chips', style: { justifyContent: 'center' } }, STARTERS.map((s) => h('button', { key: s, type: 'button', className: 'dfp-chip', onClick: () => add({ symbol: s, name: L(STARTER_NAMES[s], lang) }) }, h(Icon, { name: 'plus', size: 11 }), L(STARTER_NAMES[s], lang)))),
                )
              : h(QuoteTable, { t, lang, quotes: rows, open, setOpen, sort, setSort, renderDetail: (q) => detail(q, () => remove(q)) }),
        ),
      );
    }

    // --- account ---------------------------------------------------------------------

    function LongbridgeConnect({ t, state, reload, notify }) {
      const [login, setLogin] = useState(state?.longbridge?.login?.status === 'waiting' ? state.longbridge.login : null);
      const [error, setError] = useState('');
      const [busy, setBusy] = useState(false);
      useEffect(() => {
        if (!login || login.status !== 'waiting') return undefined;
        const timer = setInterval(() => {
          getJson(`${ROUTE}/longbridge/login`).then((b) => {
            if (!b?.ok) return;
            setLogin(b.login);
            if (b.connected || b.login?.status === 'done') {
              clearInterval(timer);
              notify?.('ok', t('connected'));
              reload();
            } else if (b.login?.status !== 'waiting') {
              clearInterval(timer);
              setError(b.login?.error ?? b.login?.status ?? '');
            }
          });
        }, 3000);
        return () => clearInterval(timer);
      }, [login?.status, login?.userCode]);
      const begin = () => {
        setError('');
        setBusy(true);
        postJson(`${ROUTE}/longbridge/login`, {})
          .then((b) => {
            if (!b?.ok) return setError(b?.reason ?? 'error');
            setLogin(b.login);
            try {
              if (b.verificationUri) window.open(b.verificationUri, '_blank', 'noopener');
            } catch {
              // The link is on screen too.
            }
          })
          .finally(() => setBusy(false));
      };
      const cancel = () => postJson(`${ROUTE}/longbridge/cancel`, {}).then(() => setLogin(null));
      if (login?.status === 'waiting') {
        return h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 12 } },
          h('div', { className: 'dfp-status' }, h(Icon, { name: 'refresh', size: 13, className: 'dfp-spin', style: { color: C.accent } }), t('waitTitle')),
          h(
            'ol',
            { className: 'dfp-ol' },
            h('li', null, t('waitStep1')),
            h('li', null, h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' } }, t('waitStep2'), login.userCode ? h('span', { className: 'dfp-code-big' }, login.userCode) : null)),
            h('li', null, t('waitStep3')),
          ),
          h(
            'div',
            { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } },
            h(Btn, { primary: true, icon: 'ext', onClick: () => window.open(login.verificationUri, '_blank', 'noopener') }, t('openLink')),
            login.userCode ? h(Btn, { icon: 'copy', onClick: () => copyText(login.userCode).then((ok) => ok && notify?.('ok', t('copied'))) }, t('copyCode')) : null,
            h(Btn, { ghost: true, onClick: cancel }, t('cancel')),
          ),
          h('div', { className: 'dfp-faint dfp-mono', style: { wordBreak: 'break-all' } }, login.verificationUri),
        );
      }
      return h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'flex-start' } }, h(Btn, { primary: true, large: true, icon: 'key', busy, onClick: begin }, t('connectBrowser')), error ? h(Muted, { style: { color: C.error } }, error) : null);
    }

    function AccountTab({ t, lang, state, reload, run, openWorkflow, notify, goSettings, addToWatch }) {
      const [data, setData] = useState(null);
      const [error, setError] = useState('');
      const [open, setOpen] = useState(null);
      const [sort, setSort] = useState('value');
      const connected = state?.longbridge?.connected;
      usePoll(
        () =>
          connected
            ? getJson(`${ROUTE}/account?view=overview`).then((b) => {
                if (b?.ok) {
                  setData({ ...b, at: new Date() });
                  setError('');
                } else setError(b?.reason ?? 'error');
              })
            : null,
        30_000,
        [connected],
      );
      const review = (state?.skills ?? []).find((e) => e.name === 'portfolio-review');
      if (!connected) {
        return h(
          'div',
          { className: 'dfp-hero' },
          h('div', { style: { display: 'flex', alignItems: 'center', gap: 10 } }, h('span', { className: 'dfp-empty-ico', style: { background: 'var(--as)', color: C.accent } }, h(Icon, { name: 'wallet', size: 20 })), h('div', null, h('div', { style: { fontWeight: 650, fontSize: 16 } }, t('heroTitle')), h(Muted, null, t('heroSub')))),
          h('div', { className: 'dfp-ben' }, ['ben1', 'ben2', 'ben3'].map((k, i) => h('div', { key: k }, h(Icon, { name: ['chart', 'spark', 'refresh'][i], size: 15, style: { color: C.accent, marginTop: 1 } }), t(k)))),
          h(LongbridgeConnect, { t, state, reload, notify }),
          h('div', { className: 'dfp-tip ac' }, h(Icon, { name: 'lock', size: 15, style: { color: C.accent, marginTop: 1 } }), h('span', null, t('safety'))),
          h(
            'div',
            { style: { display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center', borderTop: `1px solid ${C.border1}`, paddingTop: 12 } },
            h('button', { type: 'button', className: 'dfp-link', onClick: goSettings }, h(Icon, { name: 'key', size: 12 }), t('haveKeys')),
            review ? h('span', { className: 'dfp-faint' }, t('noLongbridge')) : null,
            review ? h('button', { type: 'button', className: 'dfp-link', onClick: () => openWorkflow(review) }, t('reviewWithout'), h(Icon, { name: 'right', size: 12 })) : null,
          ),
        );
      }
      const positions = [...(data?.positions ?? [])].sort((a, b) => (Number(b[sort === 'pnl' ? 'pnlPct' : 'value']) || 0) - (Number(a[sort === 'pnl' ? 'pnlPct' : 'value']) || 0));
      return h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
        error ? h('div', { className: 'dfp-tip' }, h(Icon, { name: 'info', size: 15 }), h('span', null, t('failed', { reason: error }))) : null,
        data === null && !error ? h(Skeleton, { rows: 3, height: 40 }) : null,
        data?.balances?.length
          ? h(
              'div',
              { className: 'dfp-bal' },
              data.balances.map((b) =>
                h(
                  'div',
                  { key: b.currency },
                  h('div', { className: 'dfp-faint' }, `${t('netAssets')} · ${b.currency}`),
                  h('div', { style: { fontFamily: MONO, fontSize: 19, fontWeight: 700, margin: '2px 0' } }, `${CUR[b.currency] ?? ''}${fmt(b.netAssets)}`),
                  h('div', { className: 'dfp-faint dfp-mono' }, `${t('cash')} ${fmt(b.totalCash)} · ${t('buyPower')} ${fmt(b.buyPower)}`),
                ),
              ),
            )
          : null,
        h(
          'div',
          { className: 'dfp-card' },
          h(
            'div',
            { className: 'dfp-card-h' },
            h('span', { className: 'dfp-card-t' }, t('positions')),
            positions.length ? h('span', { className: 'dfp-count' }, String(positions.length)) : null,
            positions.length > 1 ? h(Seg, { options: [['value', t('colValue')], ['pnl', t('colPnl')]], value: sort, onChange: setSort }) : null,
            h('span', { className: 'dfp-sp' }),
            data?.at ? h('span', { className: 'dfp-faint', style: { display: 'inline-flex', alignItems: 'center', gap: 6 } }, h('span', { className: 'dfp-dot live' }), t('updatedAt', { time: clock(data.at) })) : null,
            review ? h(Btn, { small: true, primary: true, icon: 'spark', title: t('reviewSub'), onClick: () => run(review, {}) }, t('review')) : null,
          ),
          positions.length === 0
            ? h(Muted, null, data ? t('noPositions') : '')
            : h(
                'div',
                { className: 'dfp-table' },
                h('div', { className: 'dfp-ptr th' }, h('span', null, t('colName')), h('span', { className: 'dfp-r dfp-hide-sm' }, t('colQty')), h('span', { className: 'dfp-r dfp-hide-sm' }, t('colPrice')), h('span', { className: 'dfp-r' }, t('colValue')), h('span', { className: 'dfp-r' }, t('colPnl'))),
                positions.map((p) => {
                  const key = `${p.channel}-${p.symbol}`;
                  const isOpen = open === key;
                  const subject = subjectText(p.name ?? p.symbol, p.symbol, lang);
                  const tear = (state?.skills ?? []).find((e) => e.name === 'stock-tear-sheet');
                  return h(
                    'div',
                    { key },
                    h(
                      'div',
                      { className: 'dfp-ptr row', role: 'button', tabIndex: 0, onClick: () => setOpen(isOpen ? null : key) },
                      h('div', { className: 'dfp-name' }, h('div', null, p.name ?? p.symbol), h('div', { className: 'dfp-mono', style: { fontSize: 11, color: C.faint } }, `${p.symbol} · ${t('colCost')} ${fmt(p.costPrice, 3)}`)),
                      h('span', { className: 'dfp-r dfp-hide-sm' }, fmt(p.quantity, 0)),
                      h('span', { className: 'dfp-r dfp-hide-sm', style: { color: tone(p.changePct) } }, fmt(p.price, 3)),
                      h('span', { className: 'dfp-r' }, `${big(p.value, lang)} ${p.currency ?? ''}`),
                      h('span', { className: 'dfp-r', style: { color: tone(p.pnl) } }, `${big(p.pnl, lang)} `, h('span', { className: 'dfp-pill', style: { minWidth: 0, color: tone(p.pnlPct), background: toneBg(p.pnlPct) } }, pct(p.pnlPct))),
                    ),
                    isOpen
                      ? h(
                          'div',
                          { style: { display: 'flex', gap: 8, padding: '6px 6px 10px', flexWrap: 'wrap' } },
                          tear ? h(Btn, { small: true, primary: true, icon: 'spark', onClick: () => run(tear, { company: subject }) }, titleOf(tear, lang)) : null,
                          h(Btn, { small: true, icon: 'plus', onClick: () => addToWatch(p) }, t('addToWatch')),
                        )
                      : null,
                  );
                }),
              ),
        ),
      );
    }

    // --- workflows -------------------------------------------------------------------

    function KindBadge({ t, e }) {
      if (e.kind === 'agent') return h(Badge, { tone: 'ac' }, h(Icon, { name: 'spark', size: 10 }), t('kind_agent'));
      if (e.kind === 'command') return h(Badge, null, t('kind_command'));
      return null;
    }
    function DataBadge({ t, e }) {
      const d = dataOf(e);
      return h(Badge, { tone: d === 'public' ? 'ok' : d === 'yours' ? 'wn' : 'ac', title: t(`dataWhy_${d}`) }, t(`data_${d}`));
    }

    function WorkflowCard({ t, lang, e, onOpen, big: large }) {
      const outs = outsOf(e);
      const ask = e.guide?.ask ? L(e.guide.ask, lang) : '';
      return h(
        'button',
        { type: 'button', className: `dfp-wf${large ? ' big' : ''}`, onClick: () => onOpen(e), title: e.name },
        h(
          'div',
          { className: 'dfp-wf-top' },
          h(FileMark, { kind: outs[0] }),
          h('div', { style: { flex: 1, minWidth: 0 } }, h('div', { className: `dfp-wf-t${e.kind === 'command' ? ' dfp-mono' : ''}` }, headOf(e, lang)), h('div', { className: 'dfp-wf-alt' }, altOf(e, lang))),
          h(KindBadge, { t, e }),
        ),
        h('div', { className: 'dfp-wf-sum' }, sumOf(e, lang)),
        large && ask ? h('div', { className: 'dfp-wf-eg' }, `“${ask}”`) : null,
        h('div', { className: 'dfp-wf-foot' }, outs.map((o) => h(Badge, { key: o }, t(`out_${o}`))), h(DataBadge, { t, e }), h('span', { className: 'dfp-sp' }), h(Icon, { name: 'right', size: 13, style: { color: C.faint } })),
      );
    }

    function Field({ t, lang, k, def, value, onChange, watchChips, autoFocus }) {
      const label = L(def?.label, lang) || k;
      const ph = L(def?.ph, lang);
      const head = h('label', { className: 'dfp-label' }, label, def?.optional ? h('span', { style: { fontWeight: 400, color: C.faint } }, `· ${t('optional')}`) : null);
      if (Array.isArray(def?.options)) {
        return h(
          'div',
          { className: 'dfp-field' },
          head,
          h('div', { className: 'dfp-chips' }, def.options.map((o) => {
            const v = L(o, lang);
            return h('button', { key: v, type: 'button', className: `dfp-chip${value === v ? ' on' : ''}`, 'aria-pressed': value === v, onClick: () => onChange(value === v ? '' : v) }, value === v ? h(Icon, { name: 'check', size: 11 }) : null, v);
          })),
        );
      }
      if (def?.symbol) {
        return h(
          'div',
          { className: 'dfp-field' },
          head,
          h(SymbolSearch, { t, lang, value, onChange, autoFocus, icon: false, placeholder: ph, onPick: (hit) => {
            const text = subjectText(hit.name, hit.symbol, lang);
            onChange(text);
            return text;
          } }),
          watchChips?.length
            ? h('div', { className: 'dfp-chips' }, h('span', { className: 'dfp-faint' }, t('fromWatch')), watchChips.map((c) => h('button', { key: c.symbol, type: 'button', className: `dfp-chip${value === c.text ? ' on' : ''}`, onClick: () => onChange(c.text) }, c.name)))
            : null,
        );
      }
      return h('div', { className: 'dfp-field' }, head, h(Input, { value, onChange, placeholder: ph, multiline: def?.multiline, ariaLabel: label }));
    }

    /** Highlight the `/name` tokens of a prompt. */
    function PromptText({ text }) {
      const parts = String(text).split(/(\/[a-z0-9][a-z0-9-]*)/g);
      return h('pre', { className: 'dfp-pre' }, parts.map((p, i) => (/^\/[a-z0-9]/.test(p) ? h('span', { key: i, className: 'dfp-tok' }, p) : p)));
    }

    function WorkflowDrawer({ t, lang, entry, state, subject, watchChips, onClose, onStart, notify, allEntries, onOpen }) {
      const fields = state?.guide?.fields ?? {};
      const keys = fieldsOf(entry);
      const [values, setValues] = useState(() => {
        const v = {};
        for (const k of keys) if (fields[k]?.symbol && subject?.text) v[k] = subject.text;
        return v;
      });
      const [edited, setEdited] = useState(null);
      const [editing, setEditing] = useState(false);
      const [busy, setBusy] = useState(false);
      const [showFull, setShowFull] = useState(false);
      useEscape(onClose);
      const g = entry.guide ?? {};
      const generated = promptFor(entry, values, lang, fields, t);
      const text = edited ?? generated;
      const set = (k, v) => setValues((s) => ({ ...s, [k]: v }));
      const firstValue = keys.map((k) => String(values[k] ?? '').trim()).find(Boolean) ?? '';
      const title = `${titleOf(entry, lang)}${firstValue ? ` · ${firstValue.slice(0, 30)}` : ''}`;
      const start = () => {
        if (busy) return;
        setBusy(true);
        Promise.resolve(onStart(text, title, entry)).finally(() => setBusy(false));
      };
      const onKeyDown = (e) => {
        if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
          e.preventDefault();
          start();
        }
      };
      const skill = entry.kind === 'command' ? allEntries.find((x) => x.name === g.of) : null;
      const cmd = g.cmd ? allEntries.find((x) => x.name === g.cmd && x.kind === 'command') : null;
      const filledSubject = String(values[keys.find((k) => fields[k]?.symbol) ?? ''] ?? '').trim();
      const exampleArg = filledSubject || (lang === 'en' ? 'Tencent' : '腾讯');
      const ask = g.ask ? L(g.ask, lang) : '';
      const originalLabel = entry.upstream && lang !== 'en' ? t('originalEn') : !entry.upstream && lang === 'en' ? t('originalZh') : t('original');
      const dir = state?.settings?.workdirShown ?? state?.settings?.workdirResolved ?? '';
      const steps = Array.isArray(g.steps) ? g.steps : [];
      return h(
        'div',
        { style: { display: 'contents' }, onKeyDown },
        h('div', { className: 'dfp-back', 'data-window-drag-exclude': true, onClick: onClose }),
        h(
          'div',
          { className: 'dfp-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': titleOf(entry, lang) },
          h(
            'div',
            { className: 'dfp-dh', 'data-window-drag': true },
            h(FileMark, { kind: outsOf(entry)[0] }),
            h(
              'div',
              { style: { flex: 1, minWidth: 0 } },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' } }, h('span', { style: { fontWeight: 700, fontSize: 17 } }, headOf(entry, lang)), h(KindBadge, { t, e: entry })),
              h('div', { className: 'dfp-faint', style: { marginTop: 2 } }, altOf(entry, lang)),
            ),
            h(IconBtn, { name: 'close', title: t('close'), onClick: onClose }),
          ),
          h(
            'div',
            { className: 'dfp-db' },
            h('div', { style: { fontSize: 14, lineHeight: 1.6 } }, sumOf(entry, lang)),
            h(
              'div',
              { className: 'dfp-meta' },
              h('span', null, t('youGet')),
              h('span', { style: { display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' } }, outsOf(entry).map((o) => h('span', { key: o, style: { display: 'inline-flex', alignItems: 'center', gap: 5 } }, h(FileMark, { kind: o, small: true }), t(`out_${o}`)))),
              h('span', null, t('dataLabel')),
              h('span', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } }, h(DataBadge, { t, e: entry }), h('span', { className: 'dfp-faint' }, t(`dataWhy_${dataOf(entry)}`))),
              skill ? h('span', null, t('skillLabel')) : null,
              skill ? h('span', null, h('button', { type: 'button', className: 'dfp-link', onClick: () => onOpen(skill) }, `${titleOf(skill, lang)} · ${skill.name}`)) : null,
              g.arg ? h('span', null, t('argLabel')) : null,
              g.arg ? h('span', null, L(g.arg, lang)) : null,
            ),
            g.tip ? h('div', { className: 'dfp-tip' }, h(Icon, { name: 'info', size: 15, style: { color: 'var(--wn)', marginTop: 1 } }), h('span', null, L(g.tip, lang))) : null,
            steps.length ? h('div', { className: 'dfp-field' }, h('span', { className: 'dfp-label' }, t('steps')), h('ol', { className: 'dfp-ol' }, steps.map((s, i) => h('li', { key: i }, L(s, lang))))) : null,
            h(
              'div',
              { className: 'dfp-field', style: { gap: 12 } },
              h('span', { className: 'dfp-label', style: { fontSize: 13, color: C.primary } }, h(Icon, { name: 'edit', size: 13 }), t('fillIn')),
              keys.map((k, i) => h(Field, { key: k, t, lang, k, def: fields[k], value: values[k] ?? '', onChange: (v) => set(k, v), watchChips: fields[k]?.symbol ? watchChips : null, autoFocus: i === 0 && !values[k] })),
            ),
            h(
              'div',
              { className: 'dfp-field' },
              h('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } }, h('span', { className: 'dfp-label' }, t('preview')), h('span', { className: 'dfp-sp' }), edited !== null ? h('button', { type: 'button', className: 'dfp-link', onClick: () => (setEdited(null), setEditing(false)) }, t('resetPrompt')) : null, h('button', { type: 'button', className: 'dfp-link', onClick: () => (setEditing(!editing), edited === null && setEdited(generated)) }, h(Icon, { name: 'edit', size: 12 }), t('edit'))),
              editing ? h(Input, { multiline: true, value: text, onChange: setEdited, style: { fontFamily: MONO, fontSize: 12, minHeight: 110 } }) : h(PromptText, { text }),
              edited !== null ? h('span', { className: 'dfp-faint' }, t('editedNote')) : null,
            ),
            h(
              'div',
              { className: 'dfp-field' },
              h('span', { className: 'dfp-label' }, h(Icon, { name: 'chat', size: 13 }), t('inChat')),
              h(
                'div',
                null,
                h('div', { className: 'dfp-use' }, h('span', null, t('typeSkill')), h('span', { className: 'dfp-code' }, `/${entry.name} ${entry.kind === 'command' && g.eg ? filledSubject || g.eg : exampleArg}`), h('span', { className: 'dfp-sp' }), h(IconBtn, { name: 'copy', title: t('copy'), onClick: () => copyText(`/${entry.name} `).then((ok) => ok && notify('ok', t('copied'))) })),
                cmd ? h('div', { className: 'dfp-use' }, h('span', null, t('typeCommand')), h('span', { className: 'dfp-code' }, `/${cmd.name} ${filledSubject || cmd.guide?.eg || exampleArg}`), h('span', { className: 'dfp-sp' }), h(IconBtn, { name: 'copy', title: t('copy'), onClick: () => copyText(`/${cmd.name} `).then((ok) => ok && notify('ok', t('copied'))) })) : null,
                ask ? h('div', { className: 'dfp-use' }, h('span', null, t('sayIt')), h('span', { style: { color: C.muted } }, `“${ask}”`)) : null,
              ),
            ),
            entry.description
              ? h(
                  'div',
                  { className: 'dfp-field' },
                  h('button', { type: 'button', className: 'dfp-link', style: { color: C.muted }, onClick: () => setShowFull(!showFull), 'aria-expanded': showFull }, h(Icon, { name: showFull ? 'down' : 'right', size: 12 }), originalLabel),
                  showFull ? h('div', { className: 'dfp-muted', style: { whiteSpace: 'pre-wrap' } }, entry.description) : null,
                )
              : null,
          ),
          h(
            'div',
            { className: 'dfp-df' },
            h('span', { className: 'dfp-faint', style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }, title: dir }, h(Icon, { name: 'folder', size: 12, style: { verticalAlign: '-2px', marginRight: 4 } }), t('startNote', { dir })),
            h(Btn, { icon: 'copy', onClick: () => copyText(text).then((ok) => ok && notify('ok', t('copied'))) }, t('copyPrompt')),
            h(Btn, { primary: true, icon: 'play', busy, onClick: start }, busy ? t('starting') : t('start'), busy ? null : h('span', { className: 'dfp-kbd' }, '⌘↵')),
          ),
        ),
      );
    }

    function HowTo({ t, dir, onHide }) {
      const steps = [
        ['1', 'how1', 'how1Sub'],
        ['2', 'how2', 'how2Sub'],
        ['3', 'how3', 'how3Sub'],
      ];
      return h(
        'div',
        { className: 'dfp-card dfp-welcome' },
        h('div', { className: 'dfp-card-h' }, h('span', { className: 'dfp-card-t' }, t('howTitle')), h('span', { className: 'dfp-sp' }), h('button', { type: 'button', className: 'dfp-link', style: { color: C.muted }, onClick: onHide }, t('hideHow'))),
        h('div', { className: 'dfp-steps' }, steps.map(([n, a, b]) => h('div', { key: n, className: 'dfp-step' }, h('span', { className: 'dfp-num' }, n), h('div', null, h('b', null, t(a)), h('span', { style: { color: C.muted } }, t(b, { dir })))))),
        h('div', { className: 'dfp-faint', style: { display: 'flex', gap: 6, alignItems: 'flex-start' } }, h(Icon, { name: 'chat', size: 13, style: { marginTop: 2 } }), t('howChat')),
      );
    }

    function WorkflowsTab({ t, lang, state, openWorkflow, subject, setSubject, ask }) {
      const [query, setQuery] = useState('');
      const [filter, setFilter] = useState('all');
      const [onlyPublic, setOnlyPublic] = useState(false);
      const [showHow, setShowHow] = useState(() => memory.get('how-hidden', false) !== true);
      const searchRef = useRef(null);
      useAutofocus(searchRef, true);
      const all = state?.skills ?? [];
      const groups = state?.groups ?? [];
      const info = state?.guide?.groups ?? {};
      const enabled = state?.settings?.skillGroups ?? [];
      const on = (g) => enabled.length === 0 || enabled.includes(g);
      const visible = all.filter((e) => on(e.group) && (!onlyPublic || dataOf(e) === 'public'));
      const workflows = visible.filter((e) => e.kind !== 'command');
      const commands = visible.filter((e) => e.kind === 'command');
      const featured = (state?.guide?.featured ?? []).map((n) => workflows.find((e) => e.name === n)).filter(Boolean);
      const recent = (memory.get('recent', []) ?? []).map((n) => all.find((e) => e.name === n)).filter(Boolean).slice(0, 6);
      const dir = state?.settings?.workdirShown ?? state?.settings?.workdirResolved ?? '';
      const hideHow = () => {
        memory.set('how-hidden', true);
        setShowHow(false);
      };
      const card = (e, large) => h(WorkflowCard, { key: `${e.kind}:${e.name}`, t, lang, e, onOpen: openWorkflow, big: large });
      const chips = [
        ['all', t('all'), workflows.length],
        ['featured', t('featured'), featured.length],
        ...groups.filter(on).map((g) => [g, L(info[g], lang) || g, workflows.filter((e) => e.group === g).length]),
        ['commands', t('commands'), commands.length],
      ].filter(([, , n]) => n > 0);
      const q = query.trim();
      let body;
      if (q !== '') {
        const hits = [...workflows, ...commands].map((e) => [e, scoreOf(e, q)]).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]).map(([e]) => e);
        body = hits.length
          ? h('div', { className: 'dfp-sec' }, h('div', { className: 'dfp-faint' }, t('found', { n: hits.length })), h('div', { className: 'dfp-grid' }, hits.map((e) => card(e))))
          : h(Empty, { icon: 'search', title: t('nothingFound', { q }) }, h(Btn, { primary: true, icon: 'chat', onClick: () => ask(q, q.slice(0, 28)) }, t('askInstead')));
      } else if (filter === 'commands') {
        body = h(
          'div',
          { className: 'dfp-sec' },
          h('div', { className: 'dfp-sec-h' }, h('span', { className: 'dfp-sec-t' }, t('commands')), h('span', { className: 'dfp-faint' }, t('commandsSub'))),
          h('div', { className: 'dfp-grid' }, commands.map((e) => card(e))),
        );
      } else if (filter === 'featured') {
        body = h('div', { className: 'dfp-sec' }, h('div', { className: 'dfp-sec-h' }, h('span', { className: 'dfp-sec-t' }, t('featured')), h('span', { className: 'dfp-faint' }, t('featuredSub'))), h('div', { className: 'dfp-grid big' }, featured.map((e) => card(e, true))));
      } else {
        const shown = filter === 'all' ? groups.filter(on) : [filter];
        body = [
          filter === 'all' && featured.length ? h('div', { key: 'featured', className: 'dfp-sec' }, h('div', { className: 'dfp-sec-h' }, h(Icon, { name: 'star', size: 14, style: { color: C.accent } }), h('span', { className: 'dfp-sec-t' }, t('featured')), h('span', { className: 'dfp-faint' }, t('featuredSub'))), h('div', { className: 'dfp-grid big' }, featured.map((e) => card(e, true)))) : null,
          ...shown.map((g) => {
            const list = workflows.filter((e) => e.group === g);
            if (!list.length) return null;
            return h('div', { key: g, className: 'dfp-sec' }, h('div', { className: 'dfp-sec-h' }, h('span', { className: 'dfp-sec-t' }, L(info[g], lang) || g), h('span', { className: 'dfp-count' }, String(list.length)), h('span', { className: 'dfp-faint' }, L(info[g]?.for, lang))), h('div', { className: 'dfp-grid' }, list.map((e) => card(e))));
          }),
        ];
      }
      return h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 16 } },
        showHow ? h(HowTo, { t, dir, onHide: hideHow }) : null,
        subject?.text ? h('div', { className: 'dfp-tip ac', style: { alignItems: 'center' } }, h(Icon, { name: 'star', size: 14, style: { color: C.accent } }), h('span', { style: { flex: 1 } }, t('subjectBanner', { subject: subject.text })), h(Btn, { small: true, ghost: true, icon: 'close', onClick: () => setSubject(null) }, t('clear'))) : null,
        h(
          'div',
          { style: { display: 'flex', flexDirection: 'column', gap: 10, position: 'sticky', top: -14, zIndex: 6, background: C.base, margin: '-14px -16px 0', padding: '14px 16px 10px', borderBottom: `1px solid ${C.border1}` } },
          h('div', { style: { display: 'flex', gap: 8, alignItems: 'center' } }, h('div', { className: 'dfp-search', style: { flex: 1 } }, h(Icon, { name: 'search', size: 14 }), h(Input, { inputRef: searchRef, value: query, onChange: setQuery, placeholder: t('searchWorkflows'), onKeyDown: (e) => e.key === 'Escape' && setQuery('') })), showHow ? null : h(Btn, { small: true, ghost: true, icon: 'help', onClick: () => (memory.set('how-hidden', false), setShowHow(true)) }, t('showHow'))),
          h(
            'div',
            { className: 'dfp-chips' },
            chips.map(([id, label, n]) => h('button', { key: id, type: 'button', className: `dfp-chip${filter === id && q === '' ? ' on' : ''}`, onClick: () => (setFilter(id), setQuery('')) }, id === 'featured' ? h(Icon, { name: 'star', size: 11 }) : null, label, h('span', { style: { opacity: 0.6, fontWeight: 400 } }, String(n)))),
            h('span', { className: 'dfp-sp' }),
            h('label', { style: { display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 12, color: C.muted, cursor: 'pointer' } }, h(Switch, { checked: onlyPublic, onChange: setOnlyPublic, label: t('onlyPublic') }), t('onlyPublic')),
          ),
          recent.length && q === '' ? h('div', { className: 'dfp-chips' }, h('span', { className: 'dfp-faint', style: { display: 'inline-flex', alignItems: 'center', gap: 4 } }, h(Icon, { name: 'clock', size: 12 }), t('recent')), recent.map((e) => h('button', { key: e.name, type: 'button', className: 'dfp-chip', onClick: () => openWorkflow(e) }, headOf(e, lang)))) : null,
        ),
        body,
      );
    }

    // --- settings --------------------------------------------------------------------

    function SettingsTab({ t, lang, state, setState, reload, notify }) {
      const s = state?.settings ?? {};
      const lb = state?.longbridge ?? {};
      const initial = () => ({ longbridgeRegion: s.longbridgeRegion ?? 'cn', longbridgeQuotes: s.longbridgeQuotes !== false, secContact: s.secContact ?? '', workdir: s.workdir ?? '', upColor: s.upColor ?? 'red', skillGroups: s.skillGroups ?? [] });
      const [draft, setDraft] = useState(initial);
      const [saving, setSaving] = useState(false);
      const [keys, setKeys] = useState({ appKey: '', appSecret: '', accessToken: '' });
      const [showKeys, setShowKeys] = useState(false);
      const [lbNote, setLbNote] = useState('');
      const set = (k, v) => setDraft((d) => ({ ...d, [k]: v }));
      const base = initial();
      const dirty = JSON.stringify(base) !== JSON.stringify(draft);
      const save = () => {
        setSaving(true);
        postJson(`${ROUTE}/settings`, draft)
          .then((b) => {
            if (b?.ok) {
              setState(b);
              prefs.upColor = b.settings?.upColor ?? 'red';
              notify('ok', t('saved'));
            } else notify('err', t('failed', { reason: b?.reason ?? 'error' }));
          })
          .finally(() => setSaving(false));
      };
      const allGroups = state?.groups ?? [];
      const info = state?.guide?.groups ?? {};
      const groupOn = (g) => draft.skillGroups.length === 0 || draft.skillGroups.includes(g);
      const toggleGroup = (g) => {
        const current = draft.skillGroups.length === 0 ? [...allGroups] : [...draft.skillGroups];
        const next = current.includes(g) ? current.filter((x) => x !== g) : [...current, g];
        set('skillGroups', next.length === allGroups.length ? [] : next);
      };
      const counts = {};
      for (const e of state?.skills ?? []) if (e.kind !== 'command') counts[e.group] = (counts[e.group] ?? 0) + 1;
      const saveKeys = () =>
        postJson(`${ROUTE}/longbridge/apikey`, keys).then((b) => {
          if (b?.ok) {
            setKeys({ appKey: '', appSecret: '', accessToken: '' });
            setShowKeys(false);
            notify('ok', t('connected'));
            reload();
          } else setLbNote(b?.reason ?? 'error');
        });
      const test = () => postJson(`${ROUTE}/longbridge/test`, {}).then((b) => (b?.ok ? notify('ok', t('testOk', { list: (b.currencies ?? []).join(', ') })) : notify('err', b?.reason ?? 'error')));
      const logout = () =>
        postJson(`${ROUTE}/longbridge/logout`, {}).then(() => {
          setLbNote('');
          reload();
        });
      const emailOk = draft.secContact.trim() === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.secContact.trim());
      const row = (title, sub, control, below) => h('div', { className: 'dfp-set' }, h('div', { className: 'dfp-set-main' }, h('span', { className: 'dfp-set-t' }, title), sub ? h('span', { className: 'dfp-faint' }, sub) : null, below ?? null), control ?? null);
      const section = (icon, title, sub, ...children) => h('div', { className: 'dfp-card' }, h('div', { className: 'dfp-card-h' }, h(Icon, { name: icon, size: 15, style: { color: C.accent } }), h('span', { className: 'dfp-card-t' }, title), sub ? h('span', { className: 'dfp-faint' }, sub) : null), h('div', null, ...children));
      const statusLine = lb.connected ? [t(`mode_${lb.mode}`), lb.dc ? lb.dc.toUpperCase() : '', lb.expiresAt ? t('expires', { date: new Date(lb.expiresAt).toLocaleDateString() }) : ''].filter(Boolean).join(' · ') : '';
      return h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
        section(
          'wallet',
          t('lbSection'),
          t('lbSectionSub'),
          h(
            'div',
            { className: 'dfp-set' },
            h(
              'div',
              { className: 'dfp-set-main' },
              h('span', { className: 'dfp-status', style: { color: lb.connected ? 'var(--ok)' : C.muted } }, h('span', { className: `dfp-dot${lb.connected ? ' ok' : ''}` }), lb.connected ? t('connected') : t('notConnected')),
              statusLine ? h('span', { className: 'dfp-faint' }, statusLine) : null,
              lb.connected ? null : h('div', { style: { marginTop: 8 } }, h(LongbridgeConnect, { t, state, reload, notify })),
              lbNote ? h(Muted, { style: { color: C.error } }, lbNote) : null,
            ),
            lb.connected ? h('div', { style: { display: 'flex', gap: 6 } }, h(Btn, { small: true, onClick: test }, t('test')), h(Btn, { small: true, ghost: true, onClick: logout }, t('disconnect'))) : null,
          ),
          row(t('lbRegion'), null, h(Seg, { options: [['cn', t('regionCn')], ['global', t('regionGlobal')]], value: draft.longbridgeRegion, onChange: (v) => set('longbridgeRegion', v) })),
          row(t('lbQuotes'), t('lbQuotesSub'), h(Switch, { checked: draft.longbridgeQuotes, onChange: (v) => set('longbridgeQuotes', v), label: t('lbQuotes') })),
          h(
            'div',
            { style: { paddingTop: 10 } },
            h('button', { type: 'button', className: 'dfp-link', style: { color: C.muted }, onClick: () => setShowKeys(!showKeys), 'aria-expanded': showKeys }, h(Icon, { name: showKeys ? 'down' : 'right', size: 12 }), t('apikeyToggle')),
            showKeys
              ? h(
                  'div',
                  { style: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10, maxWidth: 460 } },
                  h(Input, { value: keys.appKey, onChange: (v) => setKeys((k) => ({ ...k, appKey: v })), placeholder: 'App Key' }),
                  h(Input, { type: 'password', value: keys.appSecret, onChange: (v) => setKeys((k) => ({ ...k, appSecret: v })), placeholder: 'App Secret' }),
                  h(Input, { type: 'password', value: keys.accessToken, onChange: (v) => setKeys((k) => ({ ...k, accessToken: v })), placeholder: 'Access Token' }),
                  h('span', { className: 'dfp-faint' }, t('apikeyHint')),
                  h('div', null, h(Btn, { small: true, primary: true, onClick: saveKeys, disabled: !keys.appKey || !keys.appSecret || !keys.accessToken }, t('saveVerify'))),
                )
              : null,
          ),
        ),
        section('chart', t('dataSection'), null, row(t('secContact'), emailOk ? t('secHint') : null, null, h('div', { style: { marginTop: 6, display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 460 } }, h(Input, { value: draft.secContact, onChange: (v) => set('secContact', v), placeholder: 'name@example.com' }), emailOk ? null : h('span', { className: 'dfp-faint', style: { color: C.error } }, t('secInvalid'))))),
        section('folder', t('workSection'), null, row(t('workdir'), t('workdirHint'), null, h('div', { style: { marginTop: 6 } }, h(Input, { value: draft.workdir, onChange: (v) => set('workdir', v), placeholder: s.workdirShown ?? s.workdirResolved ?? '' })))),
        section(
          'gear',
          t('lookSection'),
          null,
          row(
            t('upColor'),
            null,
            h(
              'div',
              { style: { display: 'flex', alignItems: 'center', gap: 10 } },
              h('span', { className: 'dfp-mono', style: { fontSize: 12 } }, h('span', { style: { color: draft.upColor === 'green' ? C.green : C.red } }, '+1.23%'), ' ', h('span', { style: { color: draft.upColor === 'green' ? C.red : C.green } }, '−1.23%')),
              h(Seg, { options: [['red', t('upRed')], ['green', t('upGreen')]], value: draft.upColor, onChange: (v) => set('upColor', v) }),
            ),
          ),
        ),
        section(
          'layers',
          t('skillsSection'),
          null,
          h('div', { className: 'dfp-faint', style: { marginBottom: 4 } }, t('skillsSub'), draft.skillGroups.length ? h('button', { type: 'button', className: 'dfp-link', style: { marginLeft: 8 }, onClick: () => set('skillGroups', []) }, t('allOn')) : null),
          allGroups.map((g) => row(L(info[g], lang) || g, `${L(info[g]?.for, lang)} · ${t('nSkills', { n: counts[g] ?? 0 })}`, h(Switch, { checked: groupOn(g), onChange: () => toggleGroup(g), label: L(info[g], lang) || g }))),
        ),
        dirty ? h('div', { className: 'dfp-bar' }, h('span', { className: 'dfp-dot', style: { background: 'var(--wn)' } }), h('span', { style: { flex: 1, fontSize: SMALL } }, t('unsaved')), h(Btn, { ghost: true, onClick: () => setDraft(base) }, t('discard')), h(Btn, { primary: true, busy: saving, disabled: !emailOk, onClick: save }, t('save'))) : null,
      );
    }

    // --- help ------------------------------------------------------------------------

    function HelpDrawer({ t, lang, state, onClose, ask, goWorkflows, showWelcome }) {
      useEscape(onClose);
      const dir = state?.settings?.workdirShown ?? state?.settings?.workdirResolved ?? '';
      const count = (state?.skills ?? []).filter((e) => e.kind !== 'command').length;
      return h(
        'div',
        { style: { display: 'contents' } },
        h('div', { className: 'dfp-back', 'data-window-drag-exclude': true, onClick: onClose }),
        h(
          'div',
          { className: 'dfp-drawer', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('helpTitle') },
          h('div', { className: 'dfp-dh', 'data-window-drag': true }, h(FinanceGlyph, { size: 22, active: true }), h('div', { style: { flex: 1, fontWeight: 700, fontSize: 17 } }, t('helpTitle')), h(IconBtn, { name: 'close', title: t('close'), onClick: onClose })),
          h(
            'div',
            { className: 'dfp-db' },
            h(
              'div',
              { className: 'dfp-sec' },
              h('span', { className: 'dfp-sec-t' }, t('welcomeTitle')),
              h('div', { className: 'dfp-way' }, h('div', { className: 'dfp-way-h' }, h('span', { className: 'dfp-num' }, '1'), t('way1')), h('div', { className: 'dfp-faint' }, t('way1Sub')), ['eg1', 'eg2', 'eg3'].map((k) => h('button', { key: k, type: 'button', className: 'dfp-eg', onClick: () => ask(t(k), t(k).slice(0, 28)) }, `“${t(k)}”`))),
              h('div', { className: 'dfp-way' }, h('div', { className: 'dfp-way-h' }, h('span', { className: 'dfp-num' }, '2'), t('way2')), h('div', { className: 'dfp-faint' }, t('way2Sub', { n: count })), h('div', null, h(Btn, { small: true, icon: 'layers', onClick: goWorkflows }, t('way2Go')))),
              h('div', { className: 'dfp-way' }, h('div', { className: 'dfp-way-h' }, h('span', { className: 'dfp-num' }, '3'), t('way3')), h('div', { className: 'dfp-faint' }, t('way3Sub'), ' ', h('span', { className: 'dfp-code' }, '/dcf 600519'), ' ', h('span', { className: 'dfp-code' }, '/stock-tear-sheet'))),
            ),
            h(
              'div',
              { className: 'dfp-sec' },
              h('span', { className: 'dfp-sec-t' }, t('helpTools')),
              h('div', { className: 'dfp-meta' }, TOOL_NAMES.flatMap((n) => [h('span', { key: `${n}-a`, className: 'dfp-mono' }, n), h('span', { key: `${n}-b` }, `${t(TOOL_LABEL[n])} — ${t(`toolDesc_${n}`)}`)])),
            ),
            h('div', { className: 'dfp-sec' }, h('span', { className: 'dfp-sec-t' }, t('helpData')), h(Muted, null, t('helpDataText'))),
            h('div', { className: 'dfp-sec' }, h('span', { className: 'dfp-sec-t' }, t('helpFiles')), h(Muted, null, t('helpFilesText', { dir }))),
            h('div', null, h('button', { type: 'button', className: 'dfp-link', onClick: showWelcome }, t('showWelcome'))),
          ),
        ),
      );
    }

    // --- the panel -------------------------------------------------------------------

    /**
     * The panel with the update bar in a row of its own above it. Harness on macOS has no title bar: the window moves
     * by the rows marked `data-window-drag`, less the buttons, links and fields in them, and the bar is the top row
     * while it shows. What can lie over such a row carries `data-window-drag-exclude`. Both marks do nothing in a
     * browser or on Windows.
     */
    const underBar = (Bar, Panel) => (props) =>
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', height: '100%', width: '100%', minHeight: 0, minWidth: 0 } },
        h('div', { 'data-window-drag': true, style: { flex: 'none' } }, h(Bar)),
        h('div', { style: { flex: '1 1 0%', minHeight: 0, minWidth: 0, position: 'relative' } }, h(Panel, props)),
      );

    function FinancePanel(props) {
      const t = typeof props.t === 'function' ? props.t : fallbackT;
      const lang = langOf();
      ensureStyles();
      const [tab, setTab] = useState('markets');
      const [state, setState] = useState(null);
      const [error, setError] = useState('');
      const [loading, setLoading] = useState(false);
      const [toast, setToast] = useState(null);
      const [drawer, setDrawer] = useState(null);
      const [help, setHelp] = useState(false);
      const [subject, setSubject] = useState(null);
      const [names, setNames] = useState({});
      const [welcomeKey, setWelcomeKey] = useState(0);
      const toastTimer = useRef(0);
      const notify = (kind, text, action, ms) => {
        clearTimeout(toastTimer.current);
        setToast({ kind, text, action, id: Date.now() });
        if (kind !== 'busy') toastTimer.current = setTimeout(() => setToast(null), ms ?? (action ? 6000 : 2600));
      };
      const reload = () => {
        setLoading(true);
        return getJson(`${ROUTE}/state`)
          .then((b) => {
            if (b?.ok) {
              setState(b);
              prefs.upColor = b.settings?.upColor ?? 'red';
              setError('');
            } else setError(b?.reason ?? 'error');
          })
          .catch((e) => setError(String(e?.message ?? e)))
          .finally(() => setLoading(false));
      };
      useEffect(() => {
        reload();
      }, []);
      const startChat = (text, title) => {
        notify('busy', t('starting'));
        return postJson(`${ROUTE}/start`, { text, title })
          .then((b) => {
            if (b?.ok && b.sessionId) {
              setDrawer(null);
              notify('ok', t('startedToast', { title }), { label: t('open'), run: () => props.openSession?.(b.sessionId) }, 5000);
              try {
                props.openSession?.(b.sessionId);
              } catch {
                // The conversation is in the sidebar anyway.
              }
              return true;
            }
            notify('err', t('startFailed', { reason: b?.reason ?? 'error' }), { label: t('retry'), run: () => startChat(text, title) });
            return false;
          })
          .catch((e) => {
            notify('err', t('startFailed', { reason: String(e?.message ?? e) }), { label: t('retry'), run: () => startChat(text, title) });
            return false;
          });
      };
      const remember = (entry) => memory.set('recent', [entry.name, ...(memory.get('recent', []) ?? []).filter((n) => n !== entry.name)].slice(0, 8));
      const startEntry = (text, title, entry) => {
        remember(entry);
        return startChat(text, title);
      };
      /** Start a workflow straight away with these field values. */
      const run = (entry, values) => {
        const text = promptFor(entry, values ?? {}, lang, state?.guide?.fields, t);
        const first = fieldsOf(entry).map((k) => String(values?.[k] ?? '').trim()).find(Boolean) ?? '';
        return startEntry(text, `${titleOf(entry, lang)}${first ? ` · ${first.slice(0, 30)}` : ''}`, entry);
      };
      const openWorkflow = (entry) => setDrawer(entry);
      const rememberQuotes = (quotes) => {
        const next = {};
        for (const q of quotes) if (q?.symbol && q?.name) next[q.symbol] = q.name;
        setNames((n) => ({ ...n, ...next }));
      };
      const watchChips = (state?.watchlist ?? [])
        .filter((s) => !/^(000300\.SH|HSI\.HK|SPX\.US|IXIC\.US|NDX\.US|DJIA\.US)$/.test(s))
        .slice(0, 6)
        .map((s) => ({ symbol: s, name: names[s] ?? s, text: subjectText(names[s] ?? '', s, lang) }));
      const addToWatch = (p) => {
        const list = state?.watchlist ?? [];
        if (list.includes(p.symbol)) return notify('info', t('added'));
        postJson(`${ROUTE}/watchlist`, { symbols: [...list, p.symbol] }).then((b) => b?.ok && (setState((s) => ({ ...s, watchlist: b.watchlist })), notify('ok', t('addedToast', { name: p.name ?? p.symbol }))));
      };
      const nWorkflows = (state?.skills ?? []).filter((e) => e.kind !== 'command' && ((state?.settings?.skillGroups ?? []).length === 0 || state.settings.skillGroups.includes(e.group))).length;
      const tabs = [
        ['markets', 'tabMarkets', 'chart'],
        ['account', 'tabAccount', 'wallet', state?.longbridge?.connected ? h('span', { key: 'dot', className: 'dfp-dot ok', style: { width: 6, height: 6 } }) : null],
        ['workflows', 'tabWorkflows', 'layers', nWorkflows ? h('span', { key: 'n', className: 'dfp-count' }, String(nWorkflows)) : null],
        ['settings', 'tabSettings', 'gear'],
      ];
      const ask = (text, title) => startChat(text, title);
      const goWorkflows = () => {
        setHelp(false);
        setTab('workflows');
      };
      const body = !state
        ? error
          ? h(Empty, { icon: 'info', title: t('failed', { reason: error }) }, h(Btn, { icon: 'refresh', onClick: reload }, t('retry')))
          : h('div', null, h(Muted, null, t('loading')), h(Skeleton, { rows: 6, height: 18 }))
        : tab === 'markets'
          ? h(MarketsTab, { key: `m${welcomeKey}`, t, lang, state, setState, run, ask, notify, goWorkflows, setSubject, rememberQuotes })
          : tab === 'account'
            ? h(AccountTab, { t, lang, state, reload, run, openWorkflow, notify, goSettings: () => setTab('settings'), addToWatch })
            : tab === 'workflows'
              ? h(WorkflowsTab, { t, lang, state, openWorkflow, subject, setSubject, ask })
              : h(SettingsTab, { key: JSON.stringify(state?.settings ?? {}), t, lang, state, setState, reload, notify });
      return h(
        'div',
        { className: 'dfp', 'data-dsh-finance-panel': '' },
        h(
          'div',
          { className: 'dfp-head', 'data-window-drag': true },
          h(FinanceGlyph, { size: 20, active: true }),
          h('div', { className: 'dfp-title' }, t('title')),
          About ? h(About, { style: { alignSelf: 'center' } }) : null,
          h('span', { className: 'dfp-sp' }),
          h(IconBtn, { name: 'help', title: t('help'), onClick: () => setHelp(true) }),
          h(IconBtn, { name: 'refresh', title: t('refresh'), spin: loading, onClick: reload }),
        ),
        h(
          'div',
          { className: 'dfp-tabs', role: 'tablist' },
          tabs.map(([id, key, icon, extra]) => h('button', { key: id, type: 'button', role: 'tab', 'aria-selected': tab === id, className: `dfp-tab${tab === id ? ' on' : ''}`, onClick: () => setTab(id) }, h(Icon, { name: icon, size: 14 }), t(key), extra ?? null)),
        ),
        // Keyed by tab, so each tab opens at its top rather than where the last one was scrolled.
        h('div', { key: tab, className: 'dfp-body' }, body),
        h('div', { className: 'dfp-foot' }, t('disclaimer')),
        drawer && state ? h(WorkflowDrawer, { key: `${drawer.kind}:${drawer.name}`, t, lang, entry: drawer, state, subject, watchChips, onClose: () => setDrawer(null), onStart: startEntry, notify, allEntries: state.skills ?? [], onOpen: openWorkflow }) : null,
        help && state ? h(HelpDrawer, { t, lang, state, onClose: () => setHelp(false), ask, goWorkflows, showWelcome: () => (memory.set('welcome-dismissed', false), setWelcomeKey((k) => k + 1), setHelp(false), setTab('markets')) }) : null,
        toast
          ? h(
              'div',
              { key: toast.id, className: `dfp-toast${toast.kind === 'err' ? ' er' : ''}`, role: 'status', 'aria-live': 'polite' },
              toast.kind === 'busy' ? h(Icon, { name: 'refresh', size: 14, className: 'dfp-spin' }) : toast.kind === 'ok' ? h(Icon, { name: 'check', size: 14 }) : toast.kind === 'err' ? h(Icon, { name: 'info', size: 14 }) : null,
              h('span', { style: { flex: 1 } }, toast.text),
              toast.action ? h('button', { type: 'button', className: 'dfp-link', onClick: () => (setToast(null), toast.action.run()) }, toast.action.label) : null,
              toast.kind === 'busy' ? null : h('button', { type: 'button', className: 'dfp-link', 'aria-label': t('close'), style: { opacity: 0.7, textDecoration: 'none' }, onClick: () => setToast(null) }, '✕'),
            )
          : null,
      );
    }

    // --- in the conversation ---------------------------------------------------------

    function parseArgs(block) {
      const raw = block?.argsRaw ?? block?.call?.argsRaw;
      if (typeof raw === 'string' && raw !== '') {
        try {
          return JSON.parse(raw);
        } catch {
          // Streaming.
        }
      }
      const args = block?.args;
      if (args && typeof args === 'object') {
        try {
          return typeof args.toJSON === 'function' ? args.toJSON() : { ...args };
        } catch {
          return {};
        }
      }
      return {};
    }
    function resultText(block) {
      return (Array.isArray(block?.content) ? block.content : [])
        .filter((b) => b && b.type === 'text' && typeof b.text === 'string')
        .map((b) => b.text)
        .join('\n')
        .trim();
    }
    const TOOL_LABEL = { finance_search: 'toolSearch', finance_quote: 'toolQuote', finance_history: 'toolHistory', finance_financials: 'toolFinancials', finance_company: 'toolCompany', finance_filings: 'toolFilings', finance_document: 'toolDocument', finance_market: 'toolMarket', finance_macro: 'toolMacro', finance_account: 'toolAccount', finance_watchlist: 'toolWatchlist' };
    function argSummary(name, a) {
      if (name === 'finance_quote' || name === 'finance_watchlist') return [a.action, Array.isArray(a.symbols) ? a.symbols.join(', ') : a.symbols].filter(Boolean).join(' · ');
      if (name === 'finance_search') return a.query ?? '';
      if (name === 'finance_market') return [a.view, a.market, a.board, a.sort].filter(Boolean).join(' · ');
      if (name === 'finance_macro') return a.series ?? '';
      if (name === 'finance_account') return a.view ?? 'overview';
      if (name === 'finance_document') return [a.query ? `“${a.query}”` : '', a.pages ? `p.${a.pages}` : '', String(a.url ?? '').split('/').pop()].filter(Boolean).join(' · ');
      return [a.symbol, a.statement, a.series, a.period, a.kind].filter(Boolean).join(' · ');
    }

    function FinanceToolView(props) {
      const t = typeof props.t === 'function' ? props.t : fallbackT;
      const { phase, block } = props;
      const name = String(block?.name ?? block?.call?.name ?? props.name ?? '');
      const args = parseArgs(block);
      const settled = phase === 'result';
      const text = settled ? resultText(block) : '';
      const [open, setOpen] = useState(false);
      const first = (text.split('\n').find((l) => l.trim() !== '' && !/^\|\s*-/.test(l)) ?? '').replace(/\|/g, ' ').trim();
      const failed = block?.isError || /^Error:/.test(text);
      return h(
        'div',
        { 'data-dsh-finance-tool': name, style: { fontSize: SMALL, color: C.muted, minWidth: 0 } },
        h(
          'div',
          { style: { display: 'flex', alignItems: 'baseline', gap: 8, cursor: text ? 'pointer' : 'default' }, onClick: () => text && setOpen(!open), role: text ? 'button' : undefined, 'aria-expanded': text ? open : undefined },
          h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6, color: settled && !failed ? C.label : C.faint, fontWeight: 600, flex: 'none' } }, h(FinanceGlyph, { size: 14, active: settled && !failed }), t(TOOL_LABEL[name] ?? 'title')),
          h('span', { style: { color: C.faint, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, argSummary(name, args)),
          !settled ? h('span', { style: { fontStyle: 'italic', color: C.faint } }, t('working')) : null,
          text ? h('span', { style: { color: C.faint, flex: 'none', fontSize: 10 } }, open ? '▾' : '▸') : null,
        ),
        settled ? h('div', { style: { marginTop: 3, color: failed ? C.error : C.faint, whiteSpace: open ? 'pre-wrap' : 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', userSelect: 'text', wordBreak: 'break-word', fontFamily: open ? MONO : 'inherit', fontSize: open ? 11.5 : 'inherit' } }, open ? text : first) : null,
      );
    }

    /** Whether a card has something to draw in the conversation. */
    function cardShown(c) {
      if (!c || typeof c !== 'object') return false;
      if ((c.tool === 'finance_quote' || (c.tool === 'finance_market' && c.view === 'overview')) && c.quotes?.length) return true;
      if (c.tool === 'finance_history' && c.points?.length > 1) return true;
      if (c.tool === 'finance_account' && c.positions?.length) return true;
      if (c.tool === 'finance_filings' && c.items?.length) return true;
      if (c.tool === 'finance_financials' && c.rows?.length && c.periods?.length) return true;
      return false;
    }

    function FinanceResultRow(props) {
      const t = typeof props.t === 'function' ? props.t : fallbackT;
      /** A word from the dictionary when there is one, else the value as the tool gave it. */
      const word = (prefix, value) => {
        if (!value) return '';
        const key = `${prefix}_${value}`;
        const said = t(key);
        return said && said !== key ? said : String(value);
      };
      const lang = langOf();
      ensureStyles();
      const c = props.node?.data?.card ?? props.data?.card;
      if (!cardShown(c)) return null;
      const wrap = (...children) => h('div', { className: 'dfr', 'data-dsh-finance-row': c.tool }, ...children);
      if (c.tool === 'finance_quote' || c.tool === 'finance_market') {
        return wrap(
          h(
            'div',
            { className: 'dfr-box' },
            c.quotes.slice(0, 12).map((q) =>
              h(
                'div',
                { key: q.symbol, className: 'dfr-row', style: { gridTemplateColumns: 'minmax(0,1.6fr) 1fr 0.9fr 1fr 0.7fr' } },
                h('span', { style: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, h('span', null, q.name ?? q.symbol), h('span', { className: 'mono faint', style: { fontSize: 11, marginLeft: 6 } }, q.symbol)),
                h('span', { className: 'r', style: { color: tone(q.changePct) } }, `${CUR[q.currency] ?? ''}${fmt(q.price, 3)}`),
                h('span', { className: 'r', style: { color: tone(q.changePct) } }, pct(q.changePct)),
                h('span', { className: 'r faint' }, q.index ? '' : big(q.mcap, lang)),
                h('span', { className: 'r faint' }, q.index ? '' : isNum(q.peTtm) ? `PE ${fmt(q.peTtm, 1)}` : ''),
              ),
            ),
          ),
          props.openPanel ? h('button', { type: 'button', className: 'dfr-btn', onClick: props.openPanel }, t('openPanel')) : null,
        );
      }
      if (c.tool === 'finance_history') {
        const firstV = c.points.find((p) => isNum(p[1]))?.[1];
        const lastV = [...c.points].reverse().find((p) => isNum(p[1]))?.[1];
        const change = isNum(firstV) && isNum(lastV) && firstV !== 0 ? ((lastV - firstV) / Math.abs(firstV)) * 100 : null;
        return wrap(
          h('div', { className: 'dfr-h' }, `${c.name ?? ''} ${c.symbol} · ${c.kind === 'valuation' ? c.label : word('period', c.period)} · `, h('span', { style: { color: tone(change), fontFamily: MONO } }, pct(change))),
          h('div', { className: 'dfr-box', style: { padding: '8px 10px 6px' } }, h(LineChart, { points: c.points, height: 120 })),
        );
      }
      if (c.tool === 'finance_account') {
        return wrap(
          h(
            'div',
            { className: 'dfr-box' },
            c.positions.slice(0, 12).map((p) =>
              h(
                'div',
                { key: p.symbol, className: 'dfr-row', style: { gridTemplateColumns: 'minmax(0,2fr) 1fr 0.8fr' } },
                h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, `${p.name ?? ''} `, h('span', { className: 'mono faint', style: { fontSize: 11 } }, p.symbol)),
                h('span', { className: 'r faint' }, `${big(p.value, lang)} ${p.currency ?? ''}`),
                h('span', { className: 'r', style: { color: tone(p.pnlPct) } }, pct(p.pnlPct)),
              ),
            ),
          ),
        );
      }
      if (c.tool === 'finance_filings') {
        return wrap(
          h('div', { className: 'dfr-h' }, t('filingsHead', { name: c.name ?? c.symbol ?? '', total: c.total ?? c.items.length })),
          h(
            'div',
            { className: 'dfr-box' },
            c.items.slice(0, 8).map((x, i) =>
              h(
                'div',
                { key: `${x.date}-${i}`, className: 'dfr-row', style: { gridTemplateColumns: '88px minmax(0,1fr)' } },
                h('span', { className: 'mono faint', style: { fontSize: 11.5 } }, x.date ?? ''),
                x.url ? h('a', { href: x.url, target: '_blank', rel: 'noopener noreferrer', style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, x.title) : h('span', null, x.title),
              ),
            ),
          ),
        );
      }
      if (c.tool === 'finance_financials') {
        const periods = c.periods.slice(0, 4);
        const cols = `minmax(0,1.6fr) ${periods.map(() => '1fr').join(' ')}`;
        const value = (v, unit) => (!isNum(v) ? '—' : unit === '%' ? `${fmt(v)}%` : Math.abs(Number(v)) >= 1e4 ? big(v, lang) : fmt(v));
        return wrap(
          h('div', { className: 'dfr-h' }, `${c.name ?? ''} ${c.symbol ?? ''} · ${word('statement', c.statement)}`),
          h(
            'div',
            { className: 'dfr-box' },
            h('div', { className: 'dfr-row faint', style: { gridTemplateColumns: cols, fontSize: 11.5 } }, h('span', null, ''), periods.map((p) => h('span', { key: p, className: 'r' }, p))),
            c.rows.slice(0, 8).map((r) => h('div', { key: r.label, className: 'dfr-row', style: { gridTemplateColumns: cols } }, h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, r.label), periods.map((p, i) => h('span', { key: p, className: 'r' }, value(r.values?.[i], r.unit))))),
          ),
        );
      }
      return null;
    }

    // This plugin's tool calls by id, as the feed announces them.
    const ownCalls = new Map();
    const resultDefinition = {
      kind: RESULT_KIND,
      target: 'chat',
      match: (event) => {
        if (event?.type === 'tool/call') {
          if (TOOL_NAMES.includes(event.data?.name)) ownCalls.set(String(event.data.callId), event.data.name);
          return null;
        }
        if (event?.type !== 'tool/result' || event.surfaceOp !== 'append') return null;
        const data = event.data ?? {};
        const card = data.meta?.finance;
        if (!card || typeof card !== 'object' || !TOOL_NAMES.includes(card.tool)) return null;
        const callId = String(data.message?.source?.callId ?? data.message?.toolCallId ?? '');
        return { id: callId || String(event.seq), role: 'start' };
      },
      start: (_context, match) => {
        const data = match.event.data ?? {};
        return { callId: String(data.message?.source?.callId ?? data.message?.toolCallId ?? ''), seq: match.event.seq, isError: data.message?.isError === true, card: data.meta?.finance ?? null };
      },
      update: (context) => context.state,
      buildViewNode: (context) => {
        const s = context.state;
        if (!s || s.isError || !cardShown(s.card)) return null;
        return { key: context.key, kind: RESULT_KIND, id: context.id, target: 'chat', anchorSeq: s.seq + 0.2, location: context.start.location, visibility: 'visible', groupTree: 'turn', data: s };
      },
    };

    function openPanel(ctx) {
      try {
        const layout = ctx.get?.('layout');
        if (!layout || typeof layout.selectPanel !== 'function') return false;
        layout.selectPanel(PANEL_ID);
        return true;
      } catch {
        return false;
      }
    }

    // >>> kadaliao-dsh-updates
    // Update reminders shared by every @kadaliao/dsh-* plugin. The canonical copy is shared/updates.js in
    // kadaliao/dsh-plugins, and `node scripts/sync-updates.mjs` there writes it into each plugin's client.js:
    // edit it there, not here.
    //
    // Each plugin checks only itself: once when it loads, again when its view opens, and when the window comes back to
    // the front after an hour or more, so a page left open for days still hears of a new version. It asks Harness's plugin
    // manager whether a newer version is out (`listVersions`, the same check as its Plugins page). A newer one shows
    // as a bar across the top of the view, which `opens(View)` wraps (the plugin's panel, Prompt EN's vocabulary
    // tab), and as an 「更新」 mark on the plugin's sidebar entry, which `marks(Glyph)` wraps (a dot while the sidebar
    // is folded to its icon rail). Update runs Harness's `updateBundle`: the new version is checked first, and a
    // failed install puts the old one back. Nothing runs on a timer: coming back to the window is what asks again.
    //
    // A plugin that updates itself is removed mid-update, and Harness closes its view with it; its new client half
    // then loads in place. What the update is doing lives on `window.__kadaliaoDshSelfUpdate`, where the copy that
    // comes next finds it, opens the view again (`options.reopen`) and says how it went. Copies of other versions
    // share it, so its shape only grows:
    //   handoff = { phases: { [name]: { step, from, to, requestId, title, icon, reopen, ... } }, listeners: Set<() => void> }
    //
    // `About` is the plugin's version and a link to its repository, for the plugin to put beside its title.
    // `options.version` is the client half's own version (test/updates.test.mjs keeps it equal to package.json);
    // the repository is https://github.com/kadaliao/<package name> unless `options.repo` says otherwise.
    function kadaliaoUpdates(ctx, options) {
      const HANDOFF_KEY = '__kadaliaoDshSelfUpdate';
      const SNOOZE_MS = 24 * 3600e3;
      // A version is offered once it has been public this long: npm can list a version minutes before it serves the tarball.
      const SETTLE_MS = 10 * 60e3;
      // Opening the view again this soon reuses the last answer instead of asking the registry again.
      const REUSE_MS = 60e3;
      // The window coming back to the front asks again once the last question is this old.
      const RECHECK_MS = 3600e3;
      const DONE_HIDE_MS = 15e3;
      const ACTIVE = new Set(['checking', 'removing', 'installing', 'restoring']);
      const React = options.React;
      const h = React.createElement;
      const { useEffect, useState } = React;
      const self = String(options.name);
      const STORE_KEY = `kadaliao-dsh-update:${self}`;
      const VERSION = typeof options.version === 'string' ? options.version : '';
      const REPO = typeof options.repo === 'string' && options.repo !== ''
        ? options.repo
        : `https://github.com/kadaliao/${self.replace(/^@[^/]+\//, '')}`;
      const now = typeof options.now === 'function' ? options.now : () => Date.now();
      const g = typeof window === 'object' && window !== null ? window : globalThis;

      const DICTIONARY = {
        en: {
          title: '{name} {version} is available',
          versions: '{from} → {to}',
          released: 'released {date}',
          update: 'Update',
          retry: 'Try again',
          later: 'Later',
          skip: 'Skip this version',
          close: 'Close',
          details: 'Open in Plugins',
          checking: 'Checking {version}…',
          removing: 'Removing {version}…',
          installing: 'Installing {version}…',
          restoring: 'Putting {version} back…',
          reloads: '{name} closes while it updates and opens again once the new version is in.',
          done: '{name} is updated to {version}.',
          doneRestart: '{name} is updated to {version}. Restart DeepSeek Harness to use it.',
          failed: 'Not updated: {reason}',
          failedRestored: 'Not updated, {version} is back: {reason}',
          failedRemoved: 'Not updated, and {version} could not be put back. Install it again from Plugins.',
          unknown: 'No answer from Harness; check Plugins to see which version is installed.',
          aboutVersion: 'Version {version}',
          aboutSource: 'Source code on GitHub',
          markOffer: 'Update',
          markRunning: 'Updating',
          markFailed: 'Failed',
          markRestart: 'Restart',
        },
        zh: {
          title: '{name} 有新版本 {version}',
          versions: '{from} → {to}',
          released: '{date} 发布',
          update: '更新',
          retry: '再试一次',
          later: '稍后',
          skip: '跳过此版本',
          close: '关闭',
          details: '在插件页查看',
          checking: '正在检查 {version}…',
          removing: '正在移除 {version}…',
          installing: '正在安装 {version}…',
          restoring: '正在装回 {version}…',
          reloads: '更新时{name}会先关闭，装好后自动重新打开。',
          done: '{name} 已更新到 {version}。',
          doneRestart: '{name} 已更新到 {version}，重启 DeepSeek Harness 后生效。',
          failed: '没有更新：{reason}',
          failedRestored: '没有更新，已装回 {version}：{reason}',
          failedRemoved: '没有更新，{version} 也没能装回。请到「插件」里重新安装。',
          unknown: 'Harness 没有回音，请到「插件」里看看装的是哪个版本。',
          aboutVersion: '版本 {version}',
          aboutSource: '在 GitHub 上查看源码',
          markOffer: '更新',
          markRunning: '更新中',
          markFailed: '更新失败',
          markRestart: '待重启',
        },
      };

      // The words stay out of the plugin's own dictionary: Harness's locale picks between two strings, which says the language.
      function language() {
        try {
          if (typeof ctx.locale?.resolveText === 'function') {
            const lang = ctx.locale.resolveText({ en: 'en', zh: 'zh' });
            if (lang === 'zh' || lang === 'en') return lang;
          }
        } catch {
          // The page's language below.
        }
        const lang = String(g.document?.documentElement?.lang || g.navigator?.language || 'en').toLowerCase();
        return lang.startsWith('zh') ? 'zh' : 'en';
      }

      function say(key, params) {
        const template = DICTIONARY[language()][key] ?? DICTIONARY.en[key] ?? key;
        return params ? template.replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? '')) : template;
      }

      // --- what this copy knows, and what outlives it ---------------------------------------------

      /** This copy's own view of the plugin: the Remote it may use, the last offer, and whether the view is open. */
      const local = { remote: null, offer: null, checking: false, checkedAt: 0, askedAt: 0, viewing: 0 };
      const renders = new Set();

      const handoff = (() => {
        let current = g[HANDOFF_KEY];
        if (current === null || typeof current !== 'object' || current.phases === null || typeof current.phases !== 'object') {
          current = { phases: {}, listeners: new Set() };
          try {
            g[HANDOFF_KEY] = current;
          } catch {
            // A frozen global keeps the update to this copy.
          }
        }
        if (!(current.listeners instanceof Set)) current.listeners = new Set();
        return current;
      })();

      function notify() {
        for (const render of [...renders]) {
          try {
            render();
          } catch {
            // One view failing leaves the others.
          }
        }
      }

      /** Every copy alive redraws: an update a removed copy started ends in the copy that replaced it. */
      function emit() {
        for (const listener of [...handoff.listeners]) {
          try {
            listener();
          } catch {
            // As above.
          }
        }
        if (!handoff.listeners.has(notify)) notify();
      }

      function phaseOf() {
        const phase = handoff.phases[self];
        return phase !== null && typeof phase === 'object' ? phase : undefined;
      }

      function setPhase(phase) {
        if (phase === undefined) delete handoff.phases[self];
        else handoff.phases[self] = phase;
        emit();
      }

      // --- what this browser remembers -------------------------------------------------------------

      function emptyStore() {
        return { v: 1, snoozed: null, snoozedUntil: 0, skipped: null };
      }

      function readStore() {
        try {
          const raw = g.localStorage?.getItem(STORE_KEY);
          const value = raw ? JSON.parse(raw) : null;
          if (value !== null && typeof value === 'object' && value.v === 1) return { ...emptyStore(), ...value };
        } catch {
          // A private window or a blocked store remembers nothing.
        }
        return emptyStore();
      }

      function writeStore(change) {
        const next = { ...readStore(), ...change, v: 1 };
        try {
          g.localStorage?.setItem(STORE_KEY, JSON.stringify(next));
        } catch {
          // As above.
        }
        return next;
      }

      // --- reading Harness's answers ---------------------------------------------------------------

      function messageOf(error) {
        if (error instanceof Error) return error.message;
        return typeof error === 'string' ? error : 'unknown error';
      }

      /** A Remote answer `{ ok, value }` or `{ ok: false, error }`; a bare value passes through. */
      function unwrap(answer) {
        if (answer !== null && typeof answer === 'object' && typeof answer.ok === 'boolean') {
          return answer.ok ? { ok: true, value: answer.value } : { ok: false, message: answer.error?.message ?? 'refused' };
        }
        return { ok: true, value: answer };
      }

      async function call(remote, method, ...args) {
        try {
          const fn = remote?.pluginManager?.[method];
          if (typeof fn !== 'function') return { ok: false, message: `pluginManager.${method} is missing` };
          return unwrap(await fn.apply(remote.pluginManager, args));
        } catch (error) {
          return { ok: false, message: messageOf(error) };
        }
      }

      function installable(version) {
        return version !== null && typeof version === 'object' && typeof version.version === 'string'
          && version.bundle === true && version.incompatible === undefined && version.deprecated === undefined && version.prerelease !== true;
      }

      function settled(version, at) {
        const published = typeof version.publishedAt === 'string' ? Date.parse(version.publishedAt) : NaN;
        return !Number.isFinite(published) || published + SETTLE_MS <= at;
      }

      /** The newest version worth offering from a listing (newest first, all newer than the installed one). */
      function choose(list, at) {
        if (list === null || typeof list !== 'object' || list.status !== 'listed' || !Array.isArray(list.versions)) return undefined;
        return list.versions.find((version) => installable(version) && settled(version, at));
      }

      /** This plugin as Harness lists it: null when the list could not be read, undefined when it is not there. */
      async function mine(remote) {
        // Harness's client refuses a call with the wrong number of arguments: `listBundles` takes one since 0.3.0-rc.4
        // (which bundles to list) and took none before.
        let answer = await call(remote, 'listBundles', {});
        if (!answer.ok) answer = await call(remote, 'listBundles');
        if (!answer.ok || !Array.isArray(answer.value)) return null;
        return answer.value.find((bundle) => bundle !== null && typeof bundle === 'object' && bundle.name === self && bundle.installed !== false);
      }

      /** What is installed settles an update whose answer was lost, and retires an offer another surface applied. */
      function settleWith(bundle) {
        const version = typeof bundle?.version === 'string' ? bundle.version : undefined;
        const phase = phaseOf();
        if (phase !== undefined && (ACTIVE.has(phase.step) || phase.step === 'unknown') && version === phase.to) setPhase({ ...phase, step: 'done' });
        if (local.offer !== null && local.offer.installed !== version) {
          local.offer = null;
          local.checkedAt = 0;
        }
      }

      async function check(remote) {
        if (local.checking) return;
        local.checking = true;
        local.askedAt = now();
        try {
          const bundle = await mine(remote);
          // An unreadable list is asked again the next time the view opens.
          if (bundle === null) return;
          settleWith(bundle);
          // Only a copy installed from a registry and switched on is offered updates; a folder or Git install is not.
          if (bundle === undefined || bundle.update !== 'registry' || bundle.enabled === false || typeof bundle.version !== 'string') {
            local.offer = null;
            local.checkedAt = now();
            return;
          }
          const answer = await call(remote, 'listVersions', self, {});
          if (!answer.ok || answer.value?.status !== 'listed') return;
          const chosen = choose(answer.value, now());
          local.offer = chosen === undefined
            ? null
            : {
              name: self,
              title: bundle.meta?.title ?? null,
              icon: typeof bundle.meta?.icon === 'string' ? bundle.meta.icon : null,
              installed: typeof answer.value.installed === 'string' ? answer.value.installed : bundle.version,
              version: chosen.version,
              publishedAt: typeof chosen.publishedAt === 'string' ? chosen.publishedAt : null,
              registry: answer.value.registry === undefined ? null : answer.value.registry,
            };
          local.checkedAt = now();
        } finally {
          local.checking = false;
          emit();
        }
      }

      /** Ask unless an answer from the last minute stands. */
      function lookNow() {
        if (local.remote === null || local.checking || now() - local.checkedAt < REUSE_MS) return;
        void check(local.remote).catch(() => {});
      }

      /** Ask again when the view is open and the last answer is older than a minute. */
      function maybeCheck() {
        if (local.viewing > 0) lookNow();
      }

      /** The window is in front again: ask when the last question, answered or not, is an hour old. */
      function returned() {
        if (g.document?.hidden === true) return;
        if (now() - Math.max(local.checkedAt, local.askedAt) < RECHECK_MS) return;
        lookNow();
      }

      /** Listen for the window coming back: focus, or the tab shown again. */
      function listenForReturn() {
        const doc = g.document;
        const offs = [];
        for (const target of [g, doc]) {
          if (typeof target?.addEventListener !== 'function') continue;
          const event = target === doc ? 'visibilitychange' : 'focus';
          target.addEventListener(event, returned);
          offs.push(() => target.removeEventListener?.(event, returned));
        }
        return () => {
          for (const off of offs.splice(0)) off();
        };
      }

      async function revalidate(remote) {
        const bundle = await mine(remote);
        if (bundle === null) return;
        settleWith(bundle);
        emit();
        maybeCheck();
      }

      /** The view opened: check, and return what closing it does. */
      function opened() {
        local.viewing += 1;
        maybeCheck();
        let open = true;
        return () => {
          if (!open) return;
          open = false;
          local.viewing = Math.max(0, local.viewing - 1);
        };
      }

      function uuid() {
        try {
          if (typeof g.crypto?.randomUUID === 'function') return g.crypto.randomUUID();
        } catch {
          // An insecure context has no randomUUID.
        }
        const bytes = new Uint8Array(16);
        try {
          g.crypto.getRandomValues(bytes);
        } catch {
          for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256);
        }
        bytes[6] = (bytes[6] & 0x0f) | 0x40;
        bytes[8] = (bytes[8] & 0x3f) | 0x80;
        const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
        return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
      }

      function isApplied(result) {
        const application = result?.application;
        return application === 'applied' || application === 'overridden' || application === 'restart-required';
      }

      /** How an update ended, as the bar says it. */
      function outcomeOf(answer, from) {
        if (!answer.ok) return { step: 'unknown', reason: answer.message };
        const value = answer.value ?? {};
        const result = value.result ?? {};
        if (isApplied(result)) return { step: 'done', restart: result.application === 'restart-required' };
        const reason = String(result.error?.diagnostic || result.error?.code || result.application || 'failed').trim();
        if (value.restore === undefined) return { step: 'failed', reason, kept: true };
        if (isApplied(value.restore)) return { step: 'failed', reason, restored: true, from };
        return { step: 'failed', reason, removed: true, from };
      }

      async function update() {
        const remote = local.remote;
        const offer = local.offer;
        const phase = phaseOf();
        if (remote === null || offer === null || (phase !== undefined && (ACTIVE.has(phase.step) || phase.step === 'done'))) return;
        const requestId = uuid();
        // Harness closes the view when it removes this version; the copy that comes next opens it again.
        setPhase({ step: 'checking', from: offer.installed, to: offer.version, requestId, title: offer.title, icon: offer.icon, reopen: local.viewing > 0 });
        const answer = await call(remote, 'updateBundle', self, offer.version, { registry: offer.registry, requestId });
        const outcome = outcomeOf(answer, offer.installed);
        const current = phaseOf();
        // Closed meanwhile, or a lost answer arriving after what is installed already said it worked.
        if (current?.requestId !== requestId || (outcome.step === 'unknown' && current.step === 'done')) return;
        setPhase({ ...current, ...outcome });
        if (outcome.step === 'done' && local.offer?.version === offer.version) local.offer = null;
        // A lost answer is settled by what is installed now.
        if (outcome.step === 'unknown' && local.remote !== null) await revalidate(local.remote);
      }

      function progress(event) {
        const phase = phaseOf();
        if (event === null || typeof event !== 'object' || typeof event.step !== 'string' || phase === undefined) return;
        if (phase.requestId === event.requestId && ACTIVE.has(phase.step)) setPhase({ ...phase, step: event.step });
      }

      /** What the bar shows, if anything. */
      function shown() {
        const phase = phaseOf();
        if (phase !== undefined) return { phase, offer: local.offer };
        const offer = local.offer;
        if (offer === null) return null;
        const store = readStore();
        if (store.skipped === offer.version) return null;
        if (store.snoozed === offer.version && now() < store.snoozedUntil) return null;
        return { phase: undefined, offer };
      }

      /** Forget how the last update ended; one still running stays. */
      function close() {
        const phase = phaseOf();
        if (phase === undefined || ACTIVE.has(phase.step)) return;
        if (phase.step === 'done' && local.offer?.version === phase.to) local.offer = null;
        setPhase(undefined);
      }

      function later() {
        const view = shown();
        if (view === null || (view.phase !== undefined && ACTIVE.has(view.phase.step))) return;
        close();
        if (view.offer !== null) writeStore({ snoozed: view.offer.version, snoozedUntil: now() + SNOOZE_MS });
        emit();
      }

      function skip() {
        const view = shown();
        if (view === null || view.offer === null || (view.phase !== undefined && ACTIVE.has(view.phase.step))) return;
        close();
        writeStore({ skipped: view.offer.version });
        emit();
      }

      // --- the bar ---------------------------------------------------------------------------------

      const C = {
        tint: 'color-mix(in srgb, var(--dsw-alias-brand-primary, #4d6bfe) 8%, var(--dsw-alias-bg-layer-1, #fff))',
        border: 'var(--dsw-alias-border-l1, rgba(0,0,0,.08))',
        primary: 'var(--dsw-alias-label-primary, #1f2329)',
        muted: 'var(--dsw-alias-label-secondary, #646a73)',
        faint: 'var(--dsw-alias-label-tertiary, #8f959e)',
        brand: 'var(--dsw-alias-brand-primary, #4d6bfe)',
        onBrand: 'var(--dsw-alias-label-primary-foreground, #fff)',
        ok: 'var(--dsw-alias-state-success-primary, #2ea121)',
        error: 'var(--dsw-alias-state-error-primary, #d83931)',
      };

      function titleOf(title) {
        if (title !== null && title !== undefined) {
          try {
            if (typeof ctx.locale?.resolveText === 'function') {
              const text = ctx.locale.resolveText(title);
              if (typeof text === 'string' && text !== '') return text;
            }
          } catch {
            // The fallback below.
          }
          if (typeof title === 'string') return title;
          if (typeof title === 'object') return title[language()] ?? title.en ?? self;
        }
        return self.replace(/^@kadaliao\/dsh-/, '');
      }

      function day(iso) {
        const at = typeof iso === 'string' ? new Date(iso) : null;
        if (at === null || Number.isNaN(at.getTime())) return null;
        const pad = (n) => String(n).padStart(2, '0');
        return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
      }

      /** The line of a pnpm log that says what went wrong, else its last line, kept short; the whole log goes in the tooltip. */
      function headline(text) {
        const lines = String(text ?? '').split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
        const line = lines.find((l) => /\bERR_[A-Z0-9_]+|\bERR!|\berror\b/i.test(l)) ?? lines.at(-1) ?? '';
        return line.length > 160 ? `${line.slice(0, 157)}…` : line;
      }

      function Btn({ kind, onClick, children, label }) {
        const primary = kind === 'update';
        return h(
          'button',
          {
            type: 'button',
            onClick,
            'aria-label': label,
            title: label,
            'data-kadaliao-update-action': kind,
            style: {
              font: 'inherit',
              fontSize: 12,
              lineHeight: '18px',
              padding: primary ? '3px 10px' : '3px 6px',
              borderRadius: 6,
              border: 0,
              background: primary ? C.brand : 'transparent',
              color: primary ? C.onBrand : C.muted,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              flexShrink: 0,
            },
          },
          children,
        );
      }

      /** The bar's two lines: what it is about, and the detail under it. */
      function lines(view, name) {
        const { phase, offer } = view;
        const to = phase?.to ?? offer?.version;
        const date = offer === null ? null : day(offer.publishedAt);
        const meta = offer === null ? null : [say('versions', { from: offer.installed, to: offer.version }), date === null ? null : say('released', { date })].filter(Boolean).join(' · ');
        if (phase === undefined) return { head: say('title', { name, version: to }), detail: meta, tone: 'muted' };
        if (ACTIVE.has(phase.step)) {
          const version = phase.step === 'restoring' || phase.step === 'removing' ? phase.from : phase.to;
          return { head: say(phase.step, { version }), detail: say('reloads', { name }), tone: 'muted' };
        }
        if (phase.step === 'done') return { head: say(phase.restart ? 'doneRestart' : 'done', { name, version: phase.to }), detail: null, tone: 'ok' };
        const head = say('title', { name, version: to });
        if (phase.step === 'unknown') return { head, detail: say('unknown'), tone: 'error', full: phase.reason };
        if (phase.removed) return { head, detail: say('failedRemoved', { version: phase.from }), tone: 'error', full: phase.reason };
        if (phase.restored) return { head, detail: say('failedRestored', { version: phase.from, reason: headline(phase.reason) }), tone: 'error', full: phase.reason };
        return { head, detail: say('failed', { reason: headline(phase.reason) }), tone: 'error', full: phase.reason };
      }

      /** Draws the component again whenever what the bar or the mark shows may have changed. */
      function useRedraw() {
        const [, setTick] = useState(0);
        useEffect(() => {
          const render = () => setTick((n) => n + 1);
          renders.add(render);
          return () => {
            renders.delete(render);
          };
        }, []);
      }

      function Bar() {
        useRedraw();
        const view = shown();
        const done = view?.phase?.step === 'done';
        useEffect(() => {
          if (!done) return undefined;
          const timer = setTimeout(close, DONE_HIDE_MS);
          return () => clearTimeout(timer);
        }, [done]);
        if (view === null) return null;
        const { phase, offer } = view;
        const name = titleOf(phase?.title ?? offer?.title);
        const icon = phase?.icon ?? offer?.icon ?? null;
        const busy = phase !== undefined && ACTIVE.has(phase.step);
        const text = lines(view, name);
        const navigation = (() => {
          try {
            const face = ctx.get?.('pluginNavigation');
            return typeof face?.openBundle === 'function' ? face : null;
          } catch {
            return null;
          }
        })();
        const canUpdate = offer !== null && (phase === undefined || phase.step === 'failed' || phase.step === 'unknown');
        const buttons = busy
          ? []
          : done
            ? [h(Btn, { key: 'close', kind: 'close', onClick: close, label: say('close') }, '×')]
            : [
              canUpdate ? h(Btn, { key: 'update', kind: 'update', onClick: () => void update(), label: say(phase === undefined ? 'update' : 'retry') }, say(phase === undefined ? 'update' : 'retry')) : null,
              h(Btn, { key: 'later', kind: 'later', onClick: later, label: say('later') }, say('later')),
              offer !== null ? h(Btn, { key: 'skip', kind: 'skip', onClick: skip, label: say('skip') }, say('skip')) : null,
            ].filter(Boolean);
        return h(
          'div',
          {
            role: 'status',
            'aria-live': 'polite',
            'data-kadaliao-update': phase?.step ?? 'offer',
            style: {
              display: 'flex',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '6px 10px',
              padding: '8px 12px',
              background: C.tint,
              borderBottom: `1px solid ${C.border}`,
              color: C.primary,
              fontSize: 13,
              lineHeight: '18px',
              flexShrink: 0,
              boxSizing: 'border-box',
            },
          },
          icon ? h('img', { src: icon, alt: '', width: 20, height: 20, style: { width: 20, height: 20, borderRadius: 5, flexShrink: 0, objectFit: 'cover' } }) : null,
          h(
            'div',
            { style: { flex: '1 1 180px', minWidth: 0 } },
            h(
              navigation ? 'button' : 'div',
              navigation
                ? {
                  type: 'button',
                  title: say('details'),
                  onClick: () => navigation.openBundle(self),
                  style: { font: 'inherit', fontWeight: 600, color: text.tone === 'ok' ? C.ok : C.primary, background: 'none', border: 0, padding: 0, cursor: 'pointer', textAlign: 'left' },
                }
                : { style: { fontWeight: 600, color: text.tone === 'ok' ? C.ok : C.primary } },
              text.head,
            ),
            text.detail === null
              ? null
              : h(
                'div',
                {
                  'data-kadaliao-update-detail': '',
                  title: text.full ?? undefined,
                  style: { fontSize: 12, marginTop: 1, color: text.tone === 'error' ? C.error : C.muted, overflowWrap: 'anywhere' },
                },
                text.detail,
              ),
          ),
          buttons.length === 0 ? null : h('div', { style: { display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, marginLeft: 'auto' } }, buttons),
        );
      }

      const FRAME = { display: 'flex', flexDirection: 'column', height: '100%', width: '100%', minHeight: 0, minWidth: 0 };
      const BODY = { flex: '1 1 0%', minHeight: 0, minWidth: 0, position: 'relative' };

      /** The plugin's own view, with the bar above it; opening it is what checks. The frame never changes shape, so the view is not remounted when the bar comes and goes. */
      function opens(View) {
        if (View === null || View === undefined) return View;
        return function KadaliaoUpdateFrame(props) {
          useEffect(() => opened(), []);
          return h('div', { 'data-kadaliao-update-frame': self, style: FRAME }, h(Bar, null), h('div', { style: BODY }, h(View, props)));
        };
      }

      // --- the sidebar mark -----------------------------------------------------------------------------

      /** What the plugin's sidebar entry says: an offer the bar would show, an update running or failed, or a restart owed. */
      function markOf() {
        const view = shown();
        if (view === null) return null;
        const { phase } = view;
        if (phase === undefined) return 'offer';
        if (ACTIVE.has(phase.step)) return 'running';
        if (phase.step === 'failed' || phase.step === 'unknown') return 'failed';
        return phase.step === 'done' && phase.restart ? 'restart' : null;
      }

      const MARK_WORD = { offer: 'markOffer', running: 'markRunning', failed: 'markFailed', restart: 'markRestart' };
      const MARK_INK = 'var(--dsw-alias-state-business-primary, var(--dsw-alias-brand-primary, #4d6bfe))';
      // The pill sits at the right end of the row it is drawn in; a row is a button, which this makes its containing
      // block. A sidebar row whose pin shows on hover moves the pill out of the pin's way.
      const MARK_CSS = '\n'
        + 'button:has([data-kadaliao-update-pill]){position:relative}\n'
        + 'div:hover:has(> button + button) > button [data-kadaliao-update-pill],'
        + 'div:has(> button + button):has(:focus-visible) > button [data-kadaliao-update-pill]{right:36px!important}\n';

      function injectMarkStyle() {
        const doc = g.document;
        if (typeof doc?.createElement !== 'function' || doc.head === null || doc.head === undefined) return () => {};
        const style = doc.createElement('style');
        style.setAttribute('data-kadaliao-update-style', self);
        style.textContent = MARK_CSS;
        doc.head.appendChild(style);
        return () => style.remove();
      }

      /**
       * The plugin's sidebar glyph with the update mark beside it: a pill at the end of its row (「更新」, 「更新中」,
       * 「更新失败」, 「待重启」) at the sidebar's 16px, a dot on the glyph on the folded rail's larger size. `options.pill`
       * true or false fixes which; `options.style` adjusts the pill.
       */
      function marks(Glyph, markOptions) {
        if (Glyph === null || Glyph === undefined) return Glyph;
        const fixed = typeof markOptions?.pill === 'boolean' ? markOptions.pill : null;
        const extra = markOptions?.style ?? null;
        return function KadaliaoUpdateMark(props) {
          useRedraw();
          const glyph = h(Glyph, props);
          const mark = markOf();
          if (mark === null) return glyph;
          const error = mark === 'failed';
          const ink = error ? C.error : MARK_INK;
          const pill = fixed ?? !(typeof props?.size === 'number' && props.size > 16);
          if (pill) {
            return h(
              'span',
              { 'data-kadaliao-update-mark': mark, style: { display: 'contents' } },
              glyph,
              h(
                'span',
                {
                  'data-kadaliao-update-pill': self,
                  style: {
                    position: 'absolute',
                    top: '50%',
                    right: 8,
                    transform: 'translateY(-50%)',
                    padding: '0 7px',
                    borderRadius: 9,
                    background: `color-mix(in srgb, ${ink} 12%, transparent)`,
                    color: ink,
                    fontSize: 11,
                    fontWeight: 400,
                    lineHeight: '18px',
                    whiteSpace: 'nowrap',
                    pointerEvents: 'none',
                    transition: 'right .12s ease',
                    ...extra,
                  },
                },
                say(MARK_WORD[mark]),
              ),
            );
          }
          return h(
            'span',
            { 'data-kadaliao-update-mark': mark, style: { position: 'relative', display: 'inline-flex' } },
            glyph,
            h('span', {
              'data-kadaliao-update-dot': self,
              title: say(MARK_WORD[mark]),
              style: { position: 'absolute', top: -2, right: -3, width: 7, height: 7, borderRadius: '50%', background: ink, pointerEvents: 'none' },
            }),
          );
        };
      }

      // --- version and repository -------------------------------------------------------------------

      // GitHub's mark (Octicons mark-github), drawn in the text colour.
      const GITHUB_MARK = 'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z';

      /** The plugin's version and a GitHub mark linking to its repository, small and muted; `style` overrides the colour or spacing. */
      function About(props) {
        const style = props?.style ?? null;
        const size = typeof props?.size === 'number' ? props.size : 14;
        return h(
          'span',
          {
            'data-kadaliao-about': self,
            style: { display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0, fontSize: 12, lineHeight: '16px', fontWeight: 400, color: C.faint, whiteSpace: 'nowrap', ...style },
          },
          VERSION === ''
            ? null
            : h('span', { 'data-kadaliao-version': VERSION, title: say('aboutVersion', { version: VERSION }), style: { fontVariantNumeric: 'tabular-nums', userSelect: 'text' } }, `v${VERSION}`),
          h(
            'a',
            {
              href: REPO,
              target: '_blank',
              rel: 'noopener noreferrer',
              title: say('aboutSource'),
              'aria-label': say('aboutSource'),
              'data-kadaliao-repo': REPO,
              onClick: (event) => event?.stopPropagation?.(),
              style: { display: 'inline-flex', alignItems: 'center', color: 'inherit', padding: 2, margin: -2, borderRadius: 4, textDecoration: 'none' },
            },
            h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'currentColor', 'aria-hidden': 'true', style: { display: 'block' } }, h('path', { d: GITHUB_MARK })),
          ),
        );
      }

      // --- joining ---------------------------------------------------------------------------------

      const api = { opens, marks, markOf, opened, returned, check, update, later, skip, close, shown, readStore, choose, outcomeOf, headline, local, handoff, About, version: VERSION, repo: REPO };
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => injectMarkStyle(), `${self}: update mark style`);
        ctx.effect(() => listenForReturn(), `${self}: update check on return`);
        ctx.effect(() => {
          handoff.listeners.add(notify);
          return () => {
            handoff.listeners.delete(notify);
          };
        }, `${self}: update handoff`);
      } else {
        handoff.listeners.add(notify);
      }
      if (typeof ctx.inject !== 'function') return api;
      const join = (scope) => {
        const remote = scope.remote;
        if (remote === null || typeof remote !== 'object' || typeof remote.pluginManager?.listBundles !== 'function') return undefined;
        const offs = [];
        const listen = (event, fn) => {
          try {
            const off = remote.$on?.(event, fn);
            if (typeof off === 'function') offs.push(off);
          } catch {
            // A Remote without events still checks when the view opens.
          }
        };
        local.remote = remote;
        listen('plugin-manager/changed', () => void revalidate(remote).catch(() => {}));
        listen('plugin-manager/update-state', progress);
        // A copy that replaced one mid-update opens the view Harness closed and reads how it went. Any other copy checks
        // once now, so the sidebar entry can say 「更新」 before the view is ever opened.
        const phase = phaseOf();
        if (phase !== undefined) {
          if (phase.reopen === true) {
            setPhase({ ...phase, reopen: false });
            // After apply(ctx) has registered the view, which may still be running when this joins.
            void Promise.resolve()
              .then(() => {
                if (typeof options.reopen === 'function') options.reopen();
              })
              .catch(() => {
                // The view stays closed; the bar shows the next time it opens.
              });
          }
          void revalidate(remote).catch(() => {});
        } else {
          lookNow();
        }
        emit();
        return () => {
          for (const off of offs.splice(0)) {
            try {
              off();
            } catch {
              // Already gone.
            }
          }
          if (local.remote === remote) local.remote = null;
          emit();
        };
      };
      ctx.inject(['remote', 'remote.pluginManager', 'remoteAccess'], (scope) => {
        const access = scope.remoteAccess;
        if (access !== null && typeof access === 'object' && typeof access.whenAccess === 'function') {
          // Only a Peer that may update plugins is told about updates; the owner always may.
          return access.whenAccess('pluginManager/updateBundle', () => join(scope) ?? (() => {}));
        }
        return join(scope);
      });
      return api;
    }
    // <<< kadaliao-dsh-updates

    return {
      inject: ['slots', 'locale', 'uiConversation'],
      apply(ctx) {
        localeRef = ctx.locale ?? null;
        ensureStyles();
        ctx.effect(() => ctx.locale.register(NS, DICTIONARY), 'finance: dictionaries');
        // This plugin's update reminder, checked when its own view opens (see the block above).
        const updates = kadaliaoUpdates(ctx, { React, name: '@kadaliao/dsh-finance', version: VERSION, reopen: () => openPanel(ctx) });
        About = updates.About;
        let bound = null;
        const tr = (key, params) => {
          try {
            if (bound === null && typeof ctx.locale.bind === 'function') bound = ctx.locale.bind(NS);
            if (typeof bound === 'function') return bound(key, params);
          } catch {
            // The fallback below.
          }
          return fallbackT(key, params);
        };
        const withT = (Component, extra) => (props) => h(Component, { ...props, ...extra, t: typeof props.t === 'function' ? props.t : tr });
        const open = () => openPanel(ctx);
        const openSession = (id) => {
          try {
            const ws = ctx.get?.('uiWorkspace');
            if (typeof ws?.openSession === 'function') ws.openSession(id);
          } catch {
            // The conversation shows in the sidebar.
          }
        };

        // The colour convention, before any card draws.
        if (typeof fetch === 'function') getJson(`${ROUTE}/state`).then((b) => b?.ok && (prefs.upColor = b.settings?.upColor ?? 'red')).catch(() => {});

        for (const name of TOOL_NAMES) {
          ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({ name: 'tool.call.toolview', key: name, locale: NS }, withT(FinanceToolView, { name })));
        }
        ctx.uiConversation.events.register(resultDefinition);
        ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({ name: 'conversation.chat.node', key: RESULT_KIND, locale: NS }, withT(FinanceResultRow, { openPanel: open })));
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 34, label: () => tr('title') }, updates.marks(FinanceGlyph)));
        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, underBar(updates.opens(() => null), withT(FinancePanel, { openSession }))));

        if (typeof ctx.inject === 'function') {
          ctx.inject(['commandUi'], (scope) => {
            scope.effect(
              () =>
                scope.commandUi.decorate({
                  name: 'finance',
                  available: () => typeof ctx.get?.('layout')?.selectPanel === 'function',
                  ui: { kind: 'action', run: () => void open() },
                }),
              'finance: /finance opens the panel',
            );
          });
        }
      },
    };
  },
});
