/**
 * @fileoverview Google Sheets 데이터 조회를 위한 유틸리티 함수 모음
 */

/**
 * 시트 이름과 선택적 조건을 사용하여 Google Sheets에서 데이터를 가져와 객체 배열로 변환합니다.
 * 헤더를 키로 사용하여 각 행을 객체로 만듭니다.
 *
 * @param {string} sheetName 데이터를 가져올 시트의 이름.
 * @param {function(Object): boolean} [filterFunction] 각 행(객체)에 적용할 필터 함수. true를 반환하는 행만 결과에 포함됩니다.
 * @returns {Object[]} 시트 데이터의 객체 배열.
 * @throws {Error} 시트를 찾을 수 없거나 데이터가 없는 경우 오류를 발생시킵니다.
 */
function getSheetDataAsObjects(sheetName, filterFunction) {
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(sheetName);
    if (!sheet) {
      throw new Error(`시트를 찾을 수 없습니다: ${sheetName}`);
    }

    const dataRange = sheet.getDataRange();
    const values = dataRange.getValues();

    if (values.length < 2) {
      // 헤더만 있거나 데이터가 전혀 없는 경우
      return [];
    }

    const headers = values[0].map(header => header.trim());
    const data = values.slice(1);

    let objects = data.map(row => {
      const obj = {};
      headers.forEach((header, index) => {
        // Date 객체인지 확인하고, 아니라면 그대로 할당
        obj[header] = row[index] instanceof Date ? row[index].toISOString() : row[index];
      });
      return obj;
    });

    if (filterFunction && typeof filterFunction === 'function') {
      objects = objects.filter(filterFunction);
    }

    return objects;
  } catch (e) {
    console.error(`'${sheetName}' 시트에서 데이터를 가져오는 중 오류 발생: ${e.message}`);
    throw e; // 오류를 다시 던져서 상위 호출자가 처리하도록 함
  }
}

/**
 * 'Monitor' 시트에 타임스탬프와 함께 로그 메시지를 기록합니다.
 *
 * @param {string} message 기록할 메시지.
 * @param {string} [status='INFO'] 로그의 상태 (예: 'INFO', 'ERROR', 'SUCCESS').
 */
function logToMonitor(message, status) {
  try {
    const monitorSheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Monitor');
    if (!monitorSheet) {
      // Monitor 시트가 없으면 오류를 던지는 대신 콘솔에만 기록하여 핵심 로직 중단을 방지
      console.error('\'Monitor\' 시트를 찾을 수 없어 로그를 기록할 수 없습니다.');
      return;
    }
    
    const timestamp = new Date();
    const logStatus = status || 'INFO'; // 상태값이 없으면 기본값 'INFO' 사용
    
    // 시트의 첫 번째 줄에 로그를 추가하여 최신순으로 볼 수 있도록 함
    monitorSheet.insertRowBefore(2);
    monitorSheet.getRange(2, 1, 1, 3).setValues([[timestamp, logStatus, message]]);

  } catch (e) {
    console.error(`모니터링 로그 기록 중 오류 발생: ${e.message}`);
  }
}
