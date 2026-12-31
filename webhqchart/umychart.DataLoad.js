/*
   Copyright (c) 2018 jones
 
   http://www.apache.org/licenses/LICENSE-2.0

   开源项目 https://github.com/jones2000/HQChart
 
   jones_2000@163.com

   本地数据对接类
*/

function JSLocalDataLoad()
{
    //数据
    this.Data=
    {
        Symbol:"",
        Name:"",
        KLine:{ Data:[ ] }, //k线数据 [[0=日期时间"2026-10-09", 1=昨收盘, 2=开 3=高 4=低 5=收 6=成交量 7=成交金额]]
        Minute:{ Data:[] }, //分时数据

        //指标数据
        AryIndex:
        [
            { 
                IndexName:"指标名字", 
                DateTime:[ ],   //日期时间
                AryData:
                [
                    { Name:"数据名字", Data:[], Type:0, color:"rgb(255, 52, 179)" }    //Type:0 线段  color:线段颜色
                ]
            }
        ]
    }

    // 原始K线字段序号
    this.KLINE_FIELD_ID =
    {
        DATETIME_ID: 0,         // 日期时间：日K为"2026-10-09"，分钟K为"2026-10-09 09:30"
        YCLOSE_ID: 1,           // 昨收盘
        OPEN_ID: 2,           // 开盘价
        HIGH_ID: 3,           // 最高价
        LOW_ID: 4,            // 最低价
        CLOSE_ID: 5,          // 收盘价
        VOL_ID: 6,            // 成交量
        AMOUNT_ID: 7,         // 成交金额
        FLOW_CAPITAL_ID:8,    // 流通股本，扩展字段
       
        //暂时不需要
        //POSITION_ID: 9,       // 持仓量，期货扩展字段
        //FCLOSE_ID: 10,        // 结算价，期货扩展字段
        //YFCLOSE_ID: 11,       // 前结算价，期货扩展字段
    };

    // 原始的分时字段序号
    this.MINUTE_FIELD_ID=
    {

    }

    this.SetData=function(data)
    {
        this.Data=data;
    }

    this.LoadKLine=function(chart)
    {
        var option=
        {
            KLine:{ Period:this.Data.KLine.Type }
        }

        chart.JSChartContainer.NetworkFilter=(data, callback)=>{ this.NetworkFilter(data, callback, {}); }
        chart.ChangeSymbol(this.Data.Symbol, option);
    }

    //数据对接类
    this.NetworkFilter=function(data, callback, option)
    {
        console.log(`[JSLocalData::NetworkFilter] ${data.Name} - ${data.Explain}`);
        data.PreventDefault=true;

        switch(data.Name) 
        {
            /////////////////////////////////////////////////////////////////////
            //走势图 HQChart使用教程29-走势图如何对接第3方数据1
            case 'MinuteChartContainer::RequestMinuteData':                 //分时图数据对接
                //HQChart使用教程29-走势图如何对接第3方数据2-最新分时数据
                this.Minute_RequestMinuteData(data, callback, option);
                break;
            case "MinuteChartContainer::RequestOverlayMinuteData":          //单日叠加
                //HQChart使用教程29-走势图如何对接第3方数据7-叠加股票最新分时数据
                this.Minute_RequestOverlayMinuteData(data, callback, option);
                break;

            /////////////////////////////////////////////////////////////
            //K线图
            case 'KLineChartContainer::RequestHistoryData':                 //日线全量数据下载
                //HQChart使用教程30-K线图如何对接第3方数据2-日K数据
                this.KLine_RequestHistoryData(data, callback, option);
                break;

            case 'KLineChartContainer::ReqeustHistoryMinuteData':           //分钟全量数据下载
                //HQChart使用教程30-K线图如何对接第3方数据3-1分钟K数据
                this.KLine_RequestHistoryMinuteData(data, callback,option);
                break;

            case "APIScriptIndex::ExecuteScript":   //本地指标
                this.APIIndex(data, callback, option);
                break;

        }
    }

    this.KLine_RequestHistoryData=function(data, callback, option)
    {
        data.PreventDefault=true;
        var hqchart=data.Self;
        var symbol=this.Data.Symbol;
        var name=this.Data.Name;
        var hqchartData={ name:name, symbol:symbol, data:[], ver:2.0 };
        var bFlowCapital=true; //流通股本

        //字段索引号
        var date = 0, yclose = 1, open = 2, high = 3, low = 4, close = 5, vol = 6, amount = 7, position=8;
        var fclose=9, yfclose=10;   //结算价, 前结算价
        var flowCapital=15;         //流通股本
        var preClose=null;
        if (this.Data.KLine && IFrameSplitOperator.IsNonEmptyArray(this.Data.KLine.Data))
        {
            var aryData=this.Data.KLine.Data;
            for(var i=0;i<aryData.length;++i)
            {
                var item=aryData[i];
                var kItem=[];

                var dateTime=this.ParseDateTime(item[this.KLINE_FIELD_ID.DATETIME_ID]);
                if (!IFrameSplitOperator.IsNumber(dateTime.Date) || dateTime.Date<17990101) continue;

                kItem[date]=dateTime.Date;
                kItem[yclose]=this.ParseNumber(item[this.KLINE_FIELD_ID.YCLOSE_ID]);
                kItem[open] = this.ParseNumber(item[this.KLINE_FIELD_ID.OPEN_ID]);
                kItem[high] = this.ParseNumber(item[this.KLINE_FIELD_ID.HIGH_ID]);
                kItem[low] = this.ParseNumber(item[this.KLINE_FIELD_ID.LOW_ID]);
                kItem[close] = this.ParseNumber(item[this.KLINE_FIELD_ID.CLOSE_ID]);
                kItem[vol] = this.ParseNumber(item[this.KLINE_FIELD_ID.VOL_ID]);
                kItem[amount] = this.ParseNumber(item[this.KLINE_FIELD_ID.AMOUNT_ID]);
                kItem[flowCapital]= this.ParseNumber(item[this.KLINE_FIELD_ID.FLOW_CAPITAL_ID]);    //流通股本

                if (!IFrameSplitOperator.IsNumber(kItem[yclose])) kItem[yclose]=preClose;

                preClose=kItem[close];

                //kItem[position];         //持仓(期货)
                //kItem[fclose];           //结算价(期货)
                //kItem[yfclose];         //期货前结算价

                hqchartData.data.push(kItem);
            }
        }
        
        if (hqchart && bFlowCapital) hqchart.FlowCapitalReady=true;

        callback(hqchartData);
    }

    this.KLine_RequestHistoryMinuteData=function(data, callback,option)
    {
        data.PreventDefault=true;
        var hqchart=data.Self;
        var symbol=this.Data.Symbol;
        var name=this.Data.Name;
        var hqchartData={ name:name, symbol:symbol, data:[], ver:2.0 };
        var bFlowCapital=true; //流通股本

        //字段索引号
        var date = 0, yclose = 1, open = 2, high = 3, low = 4, close = 5, vol = 6, amount = 7, time = 8, position=9;
        var fclose=10, yfclose=11;      //结算价, 前结算价
        var flowCapital=15;             //流通股本
            
        if (this.Data.KLine && IFrameSplitOperator.IsNonEmptyArray(this.Data.KLine.Data))
        {
            var aryData=this.Data.KLine.Data;
            for(var i=0;i<aryData.length;++i)
            {
                var item=aryData[i];
                var kItem=[];

                var dateTime=this.ParseDateTime(item[this.KLINE_FIELD_ID.DATETIME_ID]);
                if (!IFrameSplitOperator.IsNumber(dateTime.Date) || dateTime.Date<17990101) continue;
                if (!IFrameSplitOperator.IsNumber(dateTime.Time)) continue;

                kItem[date]=dateTime.Date;
                kItem[time]=dateTime.Time;
                kItem[yclose]=this.ParseNumber(item[this.KLINE_FIELD_ID.YCLOSE_ID]);
                kItem[open] = this.ParseNumber(item[this.KLINE_FIELD_ID.OPEN_ID]);
                kItem[high] = this.ParseNumber(item[this.KLINE_FIELD_ID.HIGH_ID]);
                kItem[low] = this.ParseNumber(item[this.KLINE_FIELD_ID.LOW_ID]);
                kItem[close] = this.ParseNumber(item[this.KLINE_FIELD_ID.CLOSE_ID]);
                kItem[vol] = this.ParseNumber(item[this.KLINE_FIELD_ID.VOL_ID]);
                kItem[amount] = this.ParseNumber(item[this.KLINE_FIELD_ID.AMOUNT_ID]);
                kItem[flowCapital]= this.ParseNumber(item[this.KLINE_FIELD_ID.FLOW_CAPITAL_ID]);    //流通股本

                //kItem[position];         //持仓(期货)
                //kItem[fclose];           //结算价(期货)
                //kItem[yfclose];         //期货前结算价
                
                hqchartData.data.push(kItem);
            }
        }
        
        if (hqchart && bFlowCapital) hqchart.FlowCapitalReady=true;

        callback(hqchartData);
    }

    this.APIIndex=function(data, callback, option)
    {
        var request=data.Request;
        var indexName=request.Data.indexname;   //指标名字
        
        var hqchart=data.HQChart;
        var aryDate=[], aryTime=[], aryVar=[];

        var finder=null;
        if (IFrameSplitOperator.IsNonEmptyArray(this.Data.AryIndex))
        {
            for(var i=0;i<this.Data.AryIndex.length;++i)
            {
                var item=this.Data.AryIndex[i];
                if (item.IndexName==indexName)
                {
                    finder=item;
                    break;
                }
            }
        }

        if (finder)
        {
            for(var i=0;i<finder.DateTime.length;++i)
            {
                var dateTime = this.ParseDateTime(finder.DateTime[i]);
                aryDate.push(dateTime.Date);
                aryTime.push(dateTime.Time);
            }

            for(var i=0;i<finder.AryData.length;++i)
            {
                var outItem=finder.AryData[i];

                if (outItem.Type==0)    //线段
                {
                    var out={ name:outItem.Name, type:0, data:outItem.Data, color:outItem.Color };
                    aryVar.push(out);
                }
                    
            }
        }

        var apiData=
        { 
            code:0, stock:{ name:hqchart.Name, symbol:hqchart.Symbol }, 
            outdata: { date:aryDate, time:aryTime,  outvar: aryVar } 
        };
                
        console.log('[JSLocalData::APIIndex] apiData ', apiData);
        callback(apiData);
    }


    //////////////////////////////////////////////////////////////////////////////////
    this.ParseDateTime = function(strValue)
    {
        var result = { Date: null, Time: null };

        if (strValue === undefined || strValue === null || strValue === '')
            return result;

        // 数值类型直接转字符串，例如 20010101 -> "20010101"
        var str = String(strValue).trim();

        // 拆分日期和时间，兼容 "2021-01-01 09:30:00"
        var datePart = str;
        var timePart = '';

        var sp = str.indexOf(' ');
        if (sp > 0)
        {
            datePart = str.substring(0, sp);
            timePart = str.substring(sp + 1);
        }

        // 日期只保留数字，兼容 2021-01-01、2021/01/01、20210101
        var dateDigits = datePart.replace(/[^0-9]/g, '');
        if (dateDigits.length >= 8)
        {
            result.Date = parseInt(dateDigits.substring(0, 8), 10);
        }

        // 时间只保留数字，兼容 09:30、09:30:00、0930、093000
        var timeDigits = timePart.replace(/[^0-9]/g, '');
        if (timeDigits.length > 0)
        {
            result.Time = parseInt(timeDigits, 10);
        }

        // 兼容 20210101093000 这种 14 位数值或字符串
        if (result.Date === null && dateDigits.length >= 14)
        {
            result.Date = parseInt(dateDigits.substring(0, 8), 10);
            result.Time = parseInt(dateDigits.substring(8, 14), 10);
        }

        return result;
    }

    this.ParseNumber=function(value)
    {
        if (IFrameSplitOperator.IsNumber(value)) return value;
        else if (IFrameSplitOperator.IsString(value)) return parseFloat(value);
        else return null;
    }
}




