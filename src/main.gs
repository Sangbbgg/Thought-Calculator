/**
 * @fileoverview 개인 자동화 허브 리비전 루프 시스템의 메인 로직
 */

// 상수 정의
const PROJECT_SHEET_NAME = 'Projects';
const TASK_SHEET_NAME = 'Tasks';
const LOCK_TIMEOUT_SECONDS = 30; // 30초

/**
 * Webhook을 통해 Make.com 시나리오를 트리거하여 리비전 워크플로우를 시작합니다.
 * 이 함수는 수동 또는 시간 기반 트리거로 실행될 수 있습니다.
 */
function triggerRevisionWorkflow() {
  // Test comment: Confirming git push functionality.
  const lock = LockService.getScriptLock();
  const lockAcquired = lock.tryLock(LOCK_TIMEOUT_SECONDS * 1000);

  if (!lockAcquired) {
    const message = '다른 프로세스가 실행 중이므로 현재 실행을 건너뜁니다.';
    console.warn(message);
    logToMonitor(message, 'WARN');
    return;
  }

  try {
    logToMonitor('리비전 워크플로우 시작', 'INFO');
    console.log('리비전 워크플로우 시작...');

    // 1. 활성 프로젝트(상태: In Progress) 데이터 조회 (낙관적 잠금을 위해 Version 정보 포함)
    const activeProjects = getSheetDataAsObjects(PROJECT_SHEET_NAME, p => p['Status'] === 'In Progress');

    if (activeProjects.length === 0) {
      const message = '현재 진행 중인 프로젝트가 없습니다.';
      console.log(message);
      logToMonitor(message, 'INFO');
      return;
    }

    // 우선순위가 가장 높은(또는 가장 먼저 생성된) 프로젝트 하나만 처리한다고 가정
    const projectToRevise = activeProjects[0];
    const projectId = projectToRevise['ID'];
    const logMessage = `리비전 대상 프로젝트: ${projectToRevise['Name']} (ID: ${projectId}, Version: ${projectToRevise['Version']})`;
    console.log(logMessage);
    logToMonitor(logMessage, 'INFO');

    // 2. 해당 프로젝트에 속한 완료된(Completed) 태스크 조회
    const completedTasks = getSheetDataAsObjects(TASK_SHEET_NAME, t => t['Project_ID'] === projectId && t['Status'] === 'Completed');

    if (completedTasks.length === 0) {
      const message = '리비전 할 완료된 태스크가 없습니다.';
      console.log(message);
      logToMonitor(message, 'INFO');
      return;
    }
    
    // 3. Webhook 페이로드 생성
    const payload = {
      project: projectToRevise,
      tasks: completedTasks,
    };

    // 4. Make.com Webhook 호출
    const webhookUrl = PropertiesService.getScriptProperties().getProperty('MAKE_WEBHOOK_URL');
    if (!webhookUrl) {
      throw new Error('MAKE_WEBHOOK_URL이(가) 스크립트 속성에 설정되지 않았습니다.');
    }

    const options = {
      method: 'post',
      contentType: 'application/json',
      payload: JSON.stringify(payload),
      muteHttpExceptions: true, // HTTP 오류 발생 시 예외를 던지지 않고 응답 객체를 반환
    };

    const response = UrlFetchApp.fetch(webhookUrl, options);
    const responseCode = response.getResponseCode();
    const responseBody = response.getContentText();

    console.log(`Webhook 호출 결과: ${responseCode}`);
    console.log(`Webhook 응답: ${responseBody}`);

    if (responseCode !== 200) {
      const errorMessage = `Webhook 호출에 실패했습니다. 응답 코드: ${responseCode}`;
      console.error(errorMessage);
      logToMonitor(errorMessage, 'ERROR');
    } else {
      const successMessage = `Webhook이 성공적으로 트리거되었습니다. (대상: ${projectToRevise['Name']})`;
      console.log(successMessage);
      logToMonitor(successMessage, 'SUCCESS');
    }

  } catch (e) {
    const errorMessage = `리비전 워크플로우 중 오류 발생: ${e.message}`;
    console.error(e.stack);
    logToMonitor(errorMessage, 'ERROR');
    // 필요 시 오류 알림 로직 추가
  } finally {
    lock.releaseLock();
    console.log('스크립트 잠금 해제.');
  }
}

/**
 * 외부 시스템(예: Make.com)에서 오는 POST 요청을 처리하는 엔드포인트입니다.
 * AppSheet API를 호출하여 프로젝트 상태를 초기화하고 버전을 업데이트하는 등의 작업을 수행할 수 있습니다.
 * 
 * @param {Object} e Apps Script의 doPost 이벤트 객체
 * @returns {ContentService.TextOutput} JSON 형식의 응답
 */
function doPost(e) {
  // 참고: 이 부분은 Make.com 시나리오의 마지막 단계에서 AppSheet API를 직접 호출하는 대신,
  // Apps Script를 거쳐서 로직을 수행하고 싶을 때 구현합니다.
  // 명세에 따르면 Make.com이 직접 AppSheet API를 호출하므로, 여기서는 요청을 기록하는 정도로만 구현합니다.

  try {
    const message = 'doPost 호출됨. 요청 내용 기록 시작.';
    console.log(message);
    logToMonitor(message, 'INFO');

    const requestBody = e.postData.contents;
    console.log(`요청 데이터: ${requestBody}`);
    logToMonitor(`doPost 요청 데이터: ${requestBody}`, 'INFO');
    
    // 보안: 요청이 신뢰할 수 있는 출처(예: Make.com)에서 왔는지 확인하는 로직 추가 가능 (예: secret token 검증)

    const responsePayload = {
      status: 'success',
      message: '요청이 성공적으로 수신 및 기록되었습니다.',
    };
    
    return ContentService.createTextOutput(JSON.stringify(responsePayload)).setMimeType(ContentService.MimeType.JSON);

  } catch (err) {
    const errorMessage = `doPost 처리 중 오류: ${err.message}`;
    console.error(err.stack);
    logToMonitor(errorMessage, 'ERROR');

    const errorPayload = {
      status: 'error',
      message: err.message,
    };

    return ContentService.createTextOutput(JSON.stringify(errorPayload)).setMimeType(ContentService.MimeType.JSON);
  }
}
